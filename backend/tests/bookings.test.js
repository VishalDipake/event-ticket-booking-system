const mongoose = require('mongoose');
const request = require('supertest');

require('dotenv').config();

const app = require('../src/app');
const Booking = require('../src/models/Booking');
const Event = require('../src/models/Event');
const User = require('../src/models/User');

const dayFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

beforeAll(async () => {
  expect(process.env.TEST_MONGODB_URI).not.toBe(process.env.MONGODB_URI);
  await mongoose.connect(process.env.TEST_MONGODB_URI);
  expect(mongoose.connection.name).toContain('test');
  await Promise.all([User.init(), Event.init(), Booking.init()]);
});

afterEach(async () => {
  await Booking.deleteMany({});
  await Event.deleteMany({});
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
});

async function registerAndLogin(overrides = {}) {
  const user = {
    name: 'Booking Tester',
    email: `booking-${new mongoose.Types.ObjectId()}@example.test`,
    password: 'a-secure-password',
    ...overrides,
  };

  await request(app).post('/api/auth/register').send(user);
  const login = await request(app).post('/api/auth/login').send({ email: user.email, password: user.password });

  return { user, token: login.body.token };
}

async function createEvent(overrides = {}) {
  return Event.create({
    name: 'Booking Event',
    code: `BOOK-${new mongoose.Types.ObjectId()}`,
    date: dayFromNow(30),
    venue: 'Booking Hall',
    category: 'Music',
    status: 'PUBLISHED',
    ticketPrice: 49.99,
    totalSeats: 100,
    availableSeats: 100,
    ...overrides,
  });
}

async function book(token, eventId, tickets) {
  return request(app)
    .post(`/api/events/${eventId}/book`)
    .set('Authorization', `Bearer ${token}`)
    .send(tickets === undefined ? {} : { tickets });
}

describe('booking system', () => {
  it('creates a confirmed booking and deducts the requested seats', async () => {
    const event = await createEvent();
    const { token } = await registerAndLogin();

    const response = await book(token, event.id, 2);
    const updatedEvent = await Event.findById(event.id);

    expect(response.status).toBe(201);
    expect(response.body.booking).toMatchObject({
      tickets: 2,
      ticketPrice: 49.99,
      totalPrice: 99.98,
      status: 'confirmed',
    });
    expect(response.body.booking).toHaveProperty('bookingDate');
    expect(updatedEvent.availableSeats).toBe(98);
    expect(await Booking.countDocuments()).toBe(1);
  });

  it('allows booking exactly one ticket', async () => {
    const event = await createEvent();
    const { token } = await registerAndLogin();

    const response = await book(token, event.id, 1);

    expect(response.status).toBe(201);
    expect(response.body.booking.tickets).toBe(1);
    expect((await Event.findById(event.id)).availableSeats).toBe(99);
  });

  it.each([undefined, 0, -1, 1.5, '2', null])('rejects invalid ticket counts: %p', async (tickets) => {
    const event = await createEvent();
    const { token } = await registerAndLogin();

    const response = await book(token, event.id, tickets);

    expect(response.status).toBe(400);
    expect((await Event.findById(event.id)).availableSeats).toBe(100);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it('rejects a booking that exceeds available seats without changing data', async () => {
    const event = await createEvent({ totalSeats: 2, availableSeats: 2 });
    const { token } = await registerAndLogin();

    const response = await book(token, event.id, 3);

    expect(response.status).toBe(400);
    expect((await Event.findById(event.id)).availableSeats).toBe(2);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it('rejects bookings for past events without changing data', async () => {
    const event = await createEvent();
    await Event.collection.updateOne({ _id: event._id }, { $set: { date: new Date(Date.now() - 1000) } });
    const { token } = await registerAndLogin();

    const response = await book(token, event.id, 1);

    expect(response.status).toBe(400);
    expect((await Event.findById(event.id)).availableSeats).toBe(100);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it.each(['CANCELLED', 'COMPLETED'])('rejects bookings for %s events', async (status) => {
    const event = await createEvent({ status });
    const { token } = await registerAndLogin();

    const response = await book(token, event.id, 1);

    expect(response.status).toBe(400);
    expect((await Event.findById(event.id)).availableSeats).toBe(100);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it('rejects an additional booking when the event is already full', async () => {
    const event = await createEvent({ totalSeats: 2, availableSeats: 0 });
    const { token } = await registerAndLogin();

    const response = await book(token, event.id, 1);

    expect(response.status).toBe(400);
    expect((await Event.findById(event.id)).availableSeats).toBe(0);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it('returns appropriate errors for invalid and nonexistent event IDs', async () => {
    const { token } = await registerAndLogin();

    const invalid = await book(token, 'not-an-event-id', 1);
    const missing = await book(token, new mongoose.Types.ObjectId(), 1);

    expect(invalid.status).toBe(400);
    expect(missing.status).toBe(404);
  });

  it('keeps price snapshots after an event ticket price changes', async () => {
    const event = await createEvent({ ticketPrice: 25 });
    const { token } = await registerAndLogin();
    await book(token, event.id, 2);
    await Event.updateOne({ _id: event._id }, { $set: { ticketPrice: 60 } });

    const response = await request(app).get('/api/bookings/me').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(1);
    expect(response.body.bookings[0]).toMatchObject({ ticketPrice: 25, totalPrice: 50, tickets: 2 });
    expect(response.body.bookings[0].event).toMatchObject({ id: event.id, name: 'Booking Event', venue: 'Booking Hall' });
  });

  it('returns only the authenticated user’s booking history', async () => {
    const event = await createEvent();
    const firstUser = await registerAndLogin();
    const secondUser = await registerAndLogin();
    await book(firstUser.token, event.id, 1);
    await book(secondUser.token, event.id, 2);

    const response = await request(app).get('/api/bookings/me').set('Authorization', `Bearer ${firstUser.token}`);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(1);
    expect(response.body.bookings[0].tickets).toBe(1);
  });

  it('cancels an owned booking and restores its seats', async () => {
    const event = await createEvent();
    const { token } = await registerAndLogin();
    const created = await book(token, event.id, 2);

    const response = await request(app)
      .post(`/api/bookings/${created.body.booking.id}/cancel`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.booking.status).toBe('cancelled');
    expect((await Event.findById(event.id)).availableSeats).toBe(100);
  });

  it('rejects cancellation by another user', async () => {
    const event = await createEvent();
    const owner = await registerAndLogin();
    const otherUser = await registerAndLogin();
    const created = await book(owner.token, event.id, 1);

    const response = await request(app)
      .post(`/api/bookings/${created.body.booking.id}/cancel`)
      .set('Authorization', `Bearer ${otherUser.token}`);

    expect(response.status).toBe(403);
    expect((await Booking.findById(created.body.booking.id)).status).toBe('confirmed');
    expect((await Event.findById(event.id)).availableSeats).toBe(99);
  });

  it('rejects cancellation after an event has started', async () => {
    const event = await createEvent();
    const { token } = await registerAndLogin();
    const created = await book(token, event.id, 1);
    await Event.collection.updateOne({ _id: event._id }, { $set: { date: new Date(Date.now() - 1000) } });

    const response = await request(app)
      .post(`/api/bookings/${created.body.booking.id}/cancel`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect((await Booking.findById(created.body.booking.id)).status).toBe('confirmed');
    expect((await Event.findById(event.id)).availableSeats).toBe(99);
  });

  it('rejects repeated cancellation without restoring seats twice', async () => {
    const event = await createEvent();
    const { token } = await registerAndLogin();
    const created = await book(token, event.id, 2);

    const first = await request(app).post(`/api/bookings/${created.body.booking.id}/cancel`).set('Authorization', `Bearer ${token}`);
    const second = await request(app).post(`/api/bookings/${created.body.booking.id}/cancel`).set('Authorization', `Bearer ${token}`);

    expect(first.status).toBe(200);
    expect(second.status).toBe(409);
    expect((await Event.findById(event.id)).availableSeats).toBe(100);
  });

  it('rolls back a failed booking without deducting seats or creating a record', async () => {
    const event = await createEvent({ totalSeats: 1, availableSeats: 1 });
    const { token } = await registerAndLogin();

    const response = await book(token, event.id, 2);

    expect(response.status).toBe(400);
    expect((await Event.findById(event.id)).availableSeats).toBe(1);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it('rolls back a failed cancellation and leaves the booking confirmed', async () => {
    const event = await createEvent();
    const { token } = await registerAndLogin();
    const created = await book(token, event.id, 1);
    await Event.deleteOne({ _id: event._id });

    const response = await request(app)
      .post(`/api/bookings/${created.body.booking.id}/cancel`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect((await Booking.findById(created.body.booking.id)).status).toBe('confirmed');
  });

  it('allows only one concurrent booking for the remaining seats', async () => {
    const event = await createEvent({ totalSeats: 1, availableSeats: 1 });
    const firstUser = await registerAndLogin();
    const secondUser = await registerAndLogin();

    const responses = await Promise.all([
      book(firstUser.token, event.id, 1),
      book(secondUser.token, event.id, 1),
    ]);

    expect(responses.map((response) => response.status).sort()).toEqual([201, 400]);
    expect((await Event.findById(event.id)).availableSeats).toBe(0);
    expect(await Booking.countDocuments()).toBe(1);
  });

  it('allows only one concurrent cancellation to restore seats', async () => {
    const event = await createEvent();
    const { token } = await registerAndLogin();
    const created = await book(token, event.id, 2);

    const responses = await Promise.all([
      request(app).post(`/api/bookings/${created.body.booking.id}/cancel`).set('Authorization', `Bearer ${token}`),
      request(app).post(`/api/bookings/${created.body.booking.id}/cancel`).set('Authorization', `Bearer ${token}`),
    ]);

    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    expect((await Event.findById(event.id)).availableSeats).toBe(100);
    expect((await Booking.findById(created.body.booking.id)).status).toBe('cancelled');
  });
});
