const mongoose = require('mongoose');
const request = require('supertest');

require('dotenv').config();

const app = require('../src/app');
const Event = require('../src/models/Event');
const User = require('../src/models/User');

const dayFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

const eventPayload = {
  name: 'Jazz Festival',
  code: 'JAZZ-2027',
  date: dayFromNow(30),
  venue: 'Riverside Hall',
  description: 'An evening of live jazz.',
  totalSeats: 100,
  availableSeats: 100,
};

beforeAll(async () => {
  expect(process.env.TEST_MONGODB_URI).not.toBe(process.env.MONGODB_URI);
  await mongoose.connect(process.env.TEST_MONGODB_URI);
  expect(mongoose.connection.name).toContain('test');
  await Promise.all([User.init(), Event.init()]);
});

afterEach(async () => {
  await Event.deleteMany({});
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
    .send({ ...eventPayload, ...overrides });
}

describe('event management', () => {
  it('allows an admin to create an event', async () => {
    const response = await createEvent(await adminToken());

    expect(response.status).toBe(201);
    expect(response.body.event).toMatchObject({
      name: eventPayload.name,
      code: eventPayload.code,
      venue: eventPayload.venue,
      totalSeats: 100,
      availableSeats: 100,
    });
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
    await createEvent(token, { code: 'ROCK-NIGHT', name: 'Rock Night', venue: 'Main Arena' });
    await createEvent(token, { code: 'COMEDY-2027', name: 'Comedy Hour', venue: 'Laugh Lounge' });

    const byName = await request(app).get('/api/events?search=ROcK');
    const byCode = await request(app).get('/api/events?search=2027');
    const byVenue = await request(app).get('/api/events?search=lounge');

    expect(byName.body.events.map((event) => event.code)).toEqual(['ROCK-NIGHT']);
    expect(byCode.body.events.map((event) => event.code)).toEqual(expect.arrayContaining(['ROCK-NIGHT', 'COMEDY-2027']));
    expect(byVenue.body.events.map((event) => event.code)).toEqual(['COMEDY-2027']);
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

  it('preserves valid availability on total-seat updates and requires an explicit valid adjustment otherwise', async () => {
    const token = await adminToken();
    const created = await createEvent(token, { totalSeats: 100, availableSeats: 80 });
    const eventId = created.body.event.id;

    const validPreserve = await request(app)
      .patch(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ totalSeats: 90 });
    const invalidPreserve = await request(app)
      .patch(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ totalSeats: 75 });
    const validAdjustment = await request(app)
      .patch(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ totalSeats: 75, availableSeats: 55 });
    const belowBookedSeats = await request(app)
      .patch(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ totalSeats: 19, availableSeats: 1 });

    expect(validPreserve.status).toBe(200);
    expect(validPreserve.body.event).toMatchObject({ totalSeats: 90, availableSeats: 80 });
    expect(invalidPreserve.status).toBe(400);
    expect(validAdjustment.status).toBe(200);
    expect(validAdjustment.body.event).toMatchObject({ totalSeats: 75, availableSeats: 55 });
    expect(belowBookedSeats.status).toBe(400);
  });
});
