const mongoose = require('mongoose');
const request = require('supertest');

require('dotenv').config();

const app = require('../src/app');
const Booking = require('../src/models/Booking');
const Event = require('../src/models/Event');
const User = require('../src/models/User');

const dayFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

const eventPayload = {
  name: 'Jazz Festival',
  code: 'JAZZ-2027',
  date: dayFromNow(30),
  venue: 'Riverside Hall',
  category: 'Music',
  description: 'An evening of live jazz.',
  ticketPrice: 49.99,
  totalSeats: 100,
  availableSeats: 100,
};

beforeAll(async () => {
  expect(process.env.TEST_MONGODB_URI).not.toBe(process.env.MONGODB_URI);
  await mongoose.connect(process.env.TEST_MONGODB_URI);
  expect(mongoose.connection.name).toContain('test');
  await Promise.all([User.init(), Event.init(), Booking.init()]);
});

afterEach(async () => {
  await Event.deleteMany({});
  await Booking.deleteMany({});
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
});

async function registerAndLogin(overrides = {}) {
  const user = {
    name: 'Event Tester',
    email: `event-${new mongoose.Types.ObjectId()}@example.test`,
    password: 'a-secure-password',
    ...overrides,
  };

  await request(app).post('/api/auth/register').send(user);
  const login = await request(app).post('/api/auth/login').send({ email: user.email, password: user.password });

  return { user, token: login.body.token };
}

async function adminToken() {
  const { user } = await registerAndLogin();
  await User.updateOne({ email: user.email }, { role: 'admin' });
  const login = await request(app).post('/api/auth/login').send({ email: user.email, password: user.password });

  return login.body.token;
}

async function createEvent(token, overrides = {}) {
  return request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${token}`)
    .send({ ...eventPayload, status: 'PUBLISHED', ...overrides });
}

describe('event management', () => {
  it('allows an admin to create an event', async () => {
    const response = await createEvent(await adminToken());

    expect(response.status).toBe(201);
    expect(response.body.event).toMatchObject({
      name: eventPayload.name,
      code: eventPayload.code,
      venue: eventPayload.venue,
      category: eventPayload.category,
      ticketPrice: eventPayload.ticketPrice,
      totalSeats: 100,
      availableSeats: 100,
    });
  });

  it('creates new events as drafts unless the admin explicitly selects a status', async () => {
      const token = await adminToken();
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({ ...eventPayload, code: 'NEW-DRAFT' });

      expect(response.status).toBe(201);
      expect(response.body.event.status).toBe('DRAFT');
      expect((await Event.findById(response.body.event.id)).status).toBe('DRAFT');
  });

  it('supports publishing, unpublishing, cancelling, and completing events', async () => {
      const token = await adminToken();
      const draft = await createEvent(token, { code: 'LIFECYCLE-DRAFT', status: 'DRAFT' });
      const publish = await request(app).post(`/api/events/${draft.body.event.id}/publish`).set('Authorization', `Bearer ${token}`);
      const unpublish = await request(app).post(`/api/events/${draft.body.event.id}/unpublish`).set('Authorization', `Bearer ${token}`);
      const publishAgain = await request(app).post(`/api/events/${draft.body.event.id}/publish`).set('Authorization', `Bearer ${token}`);
      const cancel = await request(app).post(`/api/events/${draft.body.event.id}/cancel`).set('Authorization', `Bearer ${token}`);
      const second = await createEvent(token, { code: 'LIFECYCLE-COMPLETE' });
      const complete = await request(app).post(`/api/events/${second.body.event.id}/complete`).set('Authorization', `Bearer ${token}`);

      expect([publish.body.event.status, unpublish.body.event.status, publishAgain.body.event.status, cancel.body.event.status, complete.body.event.status])
        .toEqual(['PUBLISHED', 'DRAFT', 'PUBLISHED', 'CANCELLED', 'COMPLETED']);
  });

  it('hides drafts from public listings and event details, including legacy records with no status', async () => {
      const token = await adminToken();
      const draft = await createEvent(token, { code: 'PRIVATE-DRAFT', status: 'DRAFT' });
      const legacy = await Event.collection.insertOne({
        ...eventPayload,
        code: 'LEGACY-MISSING-STATUS',
        date: new Date(eventPayload.date),
      });

      const listing = await request(app).get('/api/events');
      const draftDetails = await request(app).get(`/api/events/${draft.body.event.id}`);
      const legacyDetails = await request(app).get(`/api/events/${legacy.insertedId}`);

      expect(listing.body.events.map((event) => event.code)).not.toContain('PRIVATE-DRAFT');
      expect(listing.body.events.map((event) => event.code)).not.toContain('LEGACY-MISSING-STATUS');
      expect(draftDetails.status).toBe(404);
      expect(legacyDetails.status).toBe(404);
  });

  it('rejects publishing and cancelling events by normal users', async () => {
      const admin = await adminToken();
      const created = await createEvent(admin);
      const { token: user } = await registerAndLogin();
      const publish = await request(app).post(`/api/events/${created.body.event.id}/publish`).set('Authorization', `Bearer ${user}`);
      const cancel = await request(app).post(`/api/events/${created.body.event.id}/cancel`).set('Authorization', `Bearer ${user}`);

      expect(publish.status).toBe(403);
      expect(cancel.status).toBe(403);
  });

  it('requires authentication and admin authorization on every admin event route', async () => {
      const eventId = new mongoose.Types.ObjectId().toString();
      const routes = [
        ['get', '/api/events/admin'],
        ['get', '/api/events/admin/stats'],
        ['post', '/api/events'],
        ['post', `/api/events/${eventId}/add-seats`],
        ['post', `/api/events/${eventId}/publish`],
        ['post', `/api/events/${eventId}/unpublish`],
        ['post', `/api/events/${eventId}/cancel`],
        ['post', `/api/events/${eventId}/complete`],
        ['get', `/api/events/${eventId}/attendees`],
        ['get', `/api/events/${eventId}/bookings`],
        ['patch', `/api/events/${eventId}`],
        ['put', `/api/events/${eventId}`],
        ['delete', `/api/events/${eventId}`],
      ];
      const { token } = await registerAndLogin();

      for (const [method, path] of routes) {
        const unauthenticated = await request(app)[method](path);
        const normalUser = await request(app)[method](path).set('Authorization', `Bearer ${token}`);
        expect(unauthenticated.status).toBe(401);
        expect(normalUser.status).toBe(403);
      }
  });

  it('calculates admin statistics from stored events and confirmed bookings', async () => {
      const token = await adminToken();
      await Event.create([
        { ...eventPayload, code: 'STAT-PUBLISHED', status: 'PUBLISHED', totalSeats: 10, availableSeats: 7 },
        { ...eventPayload, code: 'STAT-DRAFT', status: 'DRAFT', totalSeats: 5, availableSeats: 5 },
        { ...eventPayload, code: 'STAT-CANCELLED', status: 'CANCELLED', totalSeats: 3, availableSeats: 1 },
      ]);
      await Event.collection.insertOne({
        ...eventPayload,
        code: 'STAT-LEGACY',
        date: new Date(eventPayload.date),
        totalSeats: 4,
        availableSeats: 4,
      });
      const attendee = await User.create({
        name: 'Stats Attendee',
        email: `stats-${new mongoose.Types.ObjectId()}@example.test`,
        password: 'a-secure-password',
      });
      const event = await Event.findOne({ code: 'STAT-PUBLISHED' });
      await Event.updateOne({ _id: event._id }, { $set: { availableSeats: 5 } });
      await require('../src/models/Booking').create([
        { user: attendee.id, event: event.id, tickets: 2, ticketPrice: 20, totalPrice: 40, status: 'confirmed' },
        { user: attendee.id, event: event.id, tickets: 1, ticketPrice: 20, totalPrice: 20, status: 'cancelled' },
      ]);

      const response = await request(app).get('/api/events/admin/stats').set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.stats).toMatchObject({
        totalEvents: 4,
        publishedEvents: 1,
        draftEvents: 2,
        cancelledEvents: 1,
        totalTicketsSold: 2,
        remainingSeats: 15,
        totalBookingCount: 2,
        revenue: 40,
    });
  });

  it('requires category and ticket price and preserves the event date-time', async () => {
    const token = await adminToken();
    const missingCategory = await createEvent(token, { category: undefined });
    const missingTicketPrice = await createEvent(token, { ticketPrice: undefined });
    const invalidTicketPrice = await createEvent(token, { ticketPrice: 0 });
    const eventDateTime = dayFromNow(31);
    const created = await createEvent(token, { code: 'DATETIME-2027', date: eventDateTime });

    expect(missingCategory.status).toBe(400);
    expect(missingTicketPrice.status).toBe(400);
    expect(invalidTicketPrice.status).toBe(400);
    expect(created.status).toBe(201);
    expect(new Date(created.body.event.date).toISOString()).toBe(eventDateTime);
  });

  it('rejects normal users from creating, updating, and deleting events', async () => {
    const admin = await adminToken();
    const created = await createEvent(admin);
    const { token } = await registerAndLogin();

    const createResponse = await createEvent(token, { code: 'USER-CREATE' });
    const updateResponse = await request(app)
      .patch(`/api/events/${created.body.event.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Unauthorized update' });
    const deleteResponse = await request(app)
      .delete(`/api/events/${created.body.event.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(createResponse.status).toBe(403);
    expect(updateResponse.status).toBe(403);
    expect(deleteResponse.status).toBe(403);
  });

  it.each([
    ['post', '/api/events'],
    ['patch', `/api/events/${new mongoose.Types.ObjectId()}`],
    ['delete', `/api/events/${new mongoose.Types.ObjectId()}`],
  ])('rejects unauthenticated users from %s %s', async (method, path) => {
    const response = await request(app)[method](path).send(eventPayload);

    expect(response.status).toBe(401);
  });

  it('rejects duplicate event codes', async () => {
    const token = await adminToken();
    await createEvent(token);

    const response = await createEvent(token, { name: 'Another Event' });

    expect(response.status).toBe(409);
  });

  it.each(['name', 'code', 'date', 'venue', 'totalSeats', 'availableSeats'])(
    'rejects missing required field %s',
    async (field) => {
      const token = await adminToken();
      const payload = { ...eventPayload };
      delete payload[field];

      const response = await request(app).post('/api/events').set('Authorization', `Bearer ${token}`).send(payload);

      expect(response.status).toBe(400);
    },
  );

  it('rejects events dated in the past', async () => {
    const response = await createEvent(await adminToken(), { date: dayFromNow(-1) });

    expect(response.status).toBe(400);
  });

  it.each([
    [{ totalSeats: 0 }],
    [{ totalSeats: 1.5 }],
    [{ availableSeats: 0 }],
    [{ availableSeats: 1.5 }],
    [{ totalSeats: 20, availableSeats: 21 }],
  ])('rejects invalid seat counts', async (overrides) => {
    const response = await createEvent(await adminToken(), overrides);

    expect(response.status).toBe(400);
  });

  it('allows an admin to update an event', async () => {
    const token = await adminToken();
    const created = await createEvent(token);

    const response = await request(app)
      .patch(`/api/events/${created.body.event.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Updated Jazz Festival', venue: 'New Riverside Hall' });

    expect(response.status).toBe(200);
    expect(response.body.event).toMatchObject({
      name: 'Updated Jazz Festival',
      venue: 'New Riverside Hall',
      totalSeats: eventPayload.totalSeats,
      availableSeats: eventPayload.availableSeats,
    });
  });

  it('preserves reserved seat counts and existing booking price snapshots when editing events', async () => {
      const admin = await adminToken();
      const created = await createEvent(admin, { totalSeats: 10, availableSeats: 10, ticketPrice: 25 });
      const attendee = await registerAndLogin();
      const booking = await request(app)
        .post(`/api/events/${created.body.event.id}/book`)
        .set('Authorization', `Bearer ${attendee.token}`)
        .send({ tickets: 2 });

      const manipulated = await request(app)
        .patch(`/api/events/${created.body.event.id}`)
        .set('Authorization', `Bearer ${admin}`)
        .send({ totalSeats: 12, availableSeats: 12, ticketPrice: 50 });
      const edited = await request(app)
        .patch(`/api/events/${created.body.event.id}`)
        .set('Authorization', `Bearer ${admin}`)
        .send({ totalSeats: 12, ticketPrice: 50 });
      const savedBooking = await Booking.findById(booking.body.booking.id);

      expect(manipulated.status).toBe(400);
      expect(edited.status).toBe(200);
      expect(edited.body.event).toMatchObject({ totalSeats: 12, availableSeats: 10, ticketPrice: 50 });
      expect(savedBooking).toMatchObject({ tickets: 2, ticketPrice: 25, totalPrice: 50 });
  });

  it('allows an admin to delete an event', async () => {
    const token = await adminToken();
    const created = await createEvent(token);

    const response = await request(app)
      .delete(`/api/events/${created.body.event.id}`)
      .set('Authorization', `Bearer ${token}`);
    const lookup = await request(app).get(`/api/events/${created.body.event.id}`);

    expect(response.status).toBe(204);
    expect(lookup.status).toBe(404);
  });

  it('lists upcoming events publicly', async () => {
    const token = await adminToken();
    await createEvent(token, { code: 'FUTURE-ONE', name: 'Future One' });
    await createEvent(token, { code: 'FUTURE-TWO', name: 'Future Two', date: dayFromNow(60) });

    const response = await request(app).get('/api/events');

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(2);
    expect(response.body.events.map((event) => event.code)).toEqual(expect.arrayContaining(['FUTURE-ONE', 'FUTURE-TWO']));
  });

  it('searches name, code, and venue with case-insensitive partial matching', async () => {
    const token = await adminToken();
    await createEvent(token, { code: 'ROCK-2027', name: 'Rock Night', venue: 'Main Arena' });
    await createEvent(token, { code: 'COMEDY-2027', name: 'Comedy Hour', venue: 'Laugh Lounge' });

    const byName = await request(app).get('/api/events?search=ROcK');
    const byCode = await request(app).get('/api/events?search=2027');
    const byVenue = await request(app).get('/api/events?search=lounge');

    expect(byName.body.events.map((event) => event.code)).toEqual(['ROCK-2027']);
    expect(byCode.body.events.map((event) => event.code)).toEqual(expect.arrayContaining(['ROCK-2027', 'COMEDY-2027']));
    expect(byVenue.body.events.map((event) => event.code)).toEqual(['COMEDY-2027']);
  });

  it('filters the public event search endpoint by name, venue, category, date range, and price range', async () => {
    const token = await adminToken();
    await createEvent(token, {
      code: 'ROCK-SEARCH',
      name: 'Rock Evening',
      venue: 'Grand Hall',
      category: 'Music',
      date: dayFromNow(10),
      ticketPrice: 25,
    });
    await createEvent(token, {
      code: 'TECH-SEARCH',
      name: 'Technology Summit',
      venue: 'Innovation Center',
      category: 'Conference',
      date: dayFromNow(20),
      ticketPrice: 150,
    });

    const byName = await request(app).get('/api/events/search?name=rock');
    const byVenue = await request(app).get('/api/events/search?venue=center');
    const byCategory = await request(app).get('/api/events/search?category=music');
    const byDateRange = await request(app).get(`/api/events/search?fromDate=${encodeURIComponent(dayFromNow(15))}&toDate=${encodeURIComponent(dayFromNow(25))}`);
    const byPriceRange = await request(app).get('/api/events/search?minPrice=100&maxPrice=200');

    expect(byName.body.events.map((event) => event.code)).toEqual(['ROCK-SEARCH']);
    expect(byVenue.body.events.map((event) => event.code)).toEqual(['TECH-SEARCH']);
    expect(byCategory.body.events.map((event) => event.code)).toEqual(['ROCK-SEARCH']);
    expect(byDateRange.body.events.map((event) => event.code)).toEqual(['TECH-SEARCH']);
    expect(byPriceRange.body.events.map((event) => event.code)).toEqual(['TECH-SEARCH']);
  });

  it('allows an admin to replace event details with PUT', async () => {
    const token = await adminToken();
    const created = await createEvent(token);

    const response = await request(app)
      .put(`/api/events/${created.body.event.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        ...eventPayload,
        name: 'Updated with PUT',
        code: 'PUT-UPDATED',
        category: 'Workshop',
        ticketPrice: 75,
      });

    expect(response.status).toBe(200);
    expect(response.body.event).toMatchObject({
      name: 'Updated with PUT',
      code: 'PUT-UPDATED',
      category: 'Workshop',
      ticketPrice: 75,
    });
  });

  it('allows only admins to add positive seats while increasing total and available seats together', async () => {
    const admin = await adminToken();
    const created = await createEvent(admin, { totalSeats: 100, availableSeats: 80 });
    const eventId = created.body.event.id;
    const adminResponse = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${admin}`)
      .send({ seats: 20 });
    const { token: userToken } = await registerAndLogin();
    const userResponse = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 10 });
    const unauthenticatedResponse = await request(app).post(`/api/events/${eventId}/add-seats`).send({ seats: 10 });
    const invalidSeatsResponse = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${admin}`)
      .send({ seats: 1.5 });

    expect(adminResponse.status).toBe(200);
    expect(adminResponse.body.event).toMatchObject({ totalSeats: 120, availableSeats: 100 });
    expect(userResponse.status).toBe(403);
    expect(unauthenticatedResponse.status).toBe(401);
    expect(invalidSeatsResponse.status).toBe(400);
  });

  it.each([
    ['get', undefined],
    ['patch', { name: 'No matter' }],
    ['delete', undefined],
  ])('returns 400 for invalid event IDs during %s', async (method, body) => {
    const requestBuilder = request(app)[method]('/api/events/not-a-valid-id');

    if (body) {
      requestBuilder.set('Authorization', `Bearer ${await adminToken()}`).send(body);
    }

    if (method === 'delete') {
      requestBuilder.set('Authorization', `Bearer ${await adminToken()}`);
    }

    const response = await requestBuilder;

    expect(response.status).toBe(400);
  });

  it('derives availability from reserved seats on capacity changes and rejects manual availability edits', async () => {
    const token = await adminToken();
    const created = await createEvent(token, { totalSeats: 100, availableSeats: 80 });
    const eventId = created.body.event.id;

    const validPreserve = await request(app)
      .patch(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ totalSeats: 90 });
    const derivedAvailability = await request(app)
      .patch(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ totalSeats: 75 });
    const invalidAdjustment = await request(app)
      .patch(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ totalSeats: 75, availableSeats: 54 });
    const validAdjustment = await request(app)
      .patch(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ totalSeats: 75, availableSeats: 55 });
    const belowBookedSeats = await request(app)
      .patch(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ totalSeats: 19, availableSeats: 1 });

    expect(validPreserve.status).toBe(200);
    expect(validPreserve.body.event).toMatchObject({ totalSeats: 90, availableSeats: 70 });
    expect(derivedAvailability.status).toBe(200);
    expect(derivedAvailability.body.event).toMatchObject({ totalSeats: 75, availableSeats: 55 });
    expect(invalidAdjustment.status).toBe(400);
    expect(validAdjustment.status).toBe(200);
    expect(validAdjustment.body.event).toMatchObject({ totalSeats: 75, availableSeats: 55 });
    expect(belowBookedSeats.status).toBe(400);
  });
});
