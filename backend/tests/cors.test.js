const request = require('supertest');
const app = require('../src/app');

describe('CORS configuration', () => {
  it('allows the configured frontend origin', async () => {
    const response = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');

    expect(response.status).toBe(200);
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('responds to preflight with the configured methods and headers', async () => {
    const response = await request(app)
      .options('/api/auth/register')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type,authorization');

    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(response.headers['access-control-allow-methods']).toEqual(expect.stringContaining('GET'));
    expect(response.headers['access-control-allow-methods']).toEqual(expect.stringContaining('POST'));
    expect(response.headers['access-control-allow-methods']).toEqual(expect.stringContaining('PUT'));
    expect(response.headers['access-control-allow-methods']).toEqual(expect.stringContaining('PATCH'));
    expect(response.headers['access-control-allow-methods']).toEqual(expect.stringContaining('DELETE'));
    expect(response.headers['access-control-allow-methods']).toEqual(expect.stringContaining('OPTIONS'));
    expect(response.headers['access-control-allow-headers']).toEqual(expect.stringContaining('Content-Type'));
    expect(response.headers['access-control-allow-headers']).toEqual(expect.stringContaining('Authorization'));
  });

  it('does not grant CORS access to an unconfigured origin', async () => {
    const response = await request(app)
      .get('/api/health')
      .set('Origin', 'https://untrusted.example');

    expect(response.status).toBe(200);
    expect(response.headers).not.toHaveProperty('access-control-allow-origin');
  });
});
