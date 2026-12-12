const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const request = require('supertest');

require('dotenv').config();

const app = require('../src/app');
const User = require('../src/models/User');
const { authenticate } = require('../src/middleware/authenticate');
const { authorize } = require('../src/middleware/authorize');

app.get('/api/auth/admin-check', authenticate, authorize('admin'), (request, response) => {
  response.status(200).json({ role: request.user.role });
});

beforeAll(async () => {
  expect(process.env.TEST_MONGODB_URI).not.toBe(process.env.MONGODB_URI);

  await mongoose.connect(process.env.TEST_MONGODB_URI);
  expect(mongoose.connection.name).toContain('test');
});

afterEach(async () => {
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe('authentication', () => {
  const registration = {
    name: 'Ada Lovelace',
    email: 'ada@example.test',
    password: 'a-secure-password',
  };

  async function registerUser(overrides = {}) {
    return request(app).post('/api/auth/register').send({ ...registration, ...overrides });
  }

  it('registers a user with safe response data', async () => {
    const response = await registerUser();

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({
      name: registration.name,
      email: registration.email,
      role: 'user',
    });
    expect(response.body.user).not.toHaveProperty('password');
  });

  it.each([
    [{ email: registration.email, password: registration.password }],
    [{ name: registration.name, email: 'invalid-email', password: registration.password }],
    [{ name: registration.name, email: registration.email, password: 'short' }],
  ])('rejects missing or invalid registration fields', async (payload) => {
    const response = await request(app).post('/api/auth/register').send(payload);

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('message');
  });

  it('rejects duplicate email registration', async () => {
    await registerUser();

    const response = await registerUser();

    expect(response.status).toBe(409);
    expect(response.body).toHaveProperty('message');
  });

  it('hashes passwords before persisting them', async () => {
    await registerUser();

    const user = await User.findOne({ email: registration.email }).select('+password');

    expect(user.password).not.toBe(registration.password);
    await expect(bcrypt.compare(registration.password, user.password)).resolves.toBe(true);
  });

  it('prevents public registration from assigning the admin role', async () => {
    const response = await registerUser({ role: 'admin' });

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe('user');
  });

  it('immediately logs in with the same credentials used to register', async () => {
    const credentials = {
      name: registration.name,
      email: `ada-${new mongoose.Types.ObjectId()}@Example.test`,
      password: registration.password,
    };
    const registered = await request(app).post('/api/auth/register').send(credentials);
    const response = await request(app).post('/api/auth/login').send({
      email: credentials.email,
      password: credentials.password,
    });

    expect(registered.status).toBe(201);
    expect(response.status).toBe(200);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).toMatchObject({ email: credentials.email.toLowerCase(), role: 'user' });
    expect(response.body.user).not.toHaveProperty('password');

    const storedUser = await User.findOne({ email: credentials.email }).select('+password');
    expect(storedUser.password).not.toBe(credentials.password);
    await expect(bcrypt.compare(credentials.password, storedUser.password)).resolves.toBe(true);
  });

  it('rejects an incorrect password', async () => {
    await registerUser();

    const response = await request(app).post('/api/auth/login').send({
      email: registration.email,
      password: 'wrong-password',
    });

    expect(response.status).toBe(401);
  });

  it('rejects a nonexistent email', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.test',
      password: registration.password,
    });

    expect(response.status).toBe(401);
  });

  it('accepts a valid JWT at the protected profile endpoint', async () => {
    await registerUser();
    const login = await request(app).post('/api/auth/login').send({
      email: registration.email,
      password: registration.password,
    });

    const response = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.token}`);

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({ email: registration.email, role: 'user' });
    expect(response.body.user).not.toHaveProperty('password');
  });

  it.each([
    [undefined],
    ['NotBearer token'],
    ['Bearer malformed-token'],
  ])('rejects missing or invalid JWTs', async (authorization) => {
    const profileRequest = request(app).get('/api/auth/me');

    if (authorization) {
      profileRequest.set('Authorization', authorization);
    }

    const response = await profileRequest;

    expect(response.status).toBe(401);
  });

  it('rejects an expired JWT', async () => {
    await registerUser();
    const user = await User.findOne({ email: registration.email });
    const token = jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '-1s' });

    const response = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
  });

  it('rejects user tokens at an admin-only operation', async () => {
    await registerUser();
    const login = await request(app).post('/api/auth/login').send({
      email: registration.email,
      password: registration.password,
    });

    const response = await request(app)
      .get('/api/auth/admin-check')
      .set('Authorization', `Bearer ${login.body.token}`);

    expect(response.status).toBe(403);
  });

  it('accepts admin tokens at an admin-only operation', async () => {
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@example.test',
      password: await bcrypt.hash('an-admin-password', 12),
      role: 'admin',
    });
    const token = jwt.sign({ sub: admin.id, role: admin.role }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN,
    });

    const response = await request(app).get('/api/auth/admin-check').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ role: 'admin' });
  });
});
