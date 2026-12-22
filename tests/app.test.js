const session = require('express-session');
const request = require('supertest');
const { createApp } = require('../src/app');

// In-memory session store so these tests need no MongoDB.
const app = createApp({
  sessionMiddleware: session({ secret: 'test', resave: false, saveUninitialized: false }),
});

describe('app smoke tests', () => {
  test('GET /health', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  test('login page renders', async () => {
    const res = await request(app).get('/login');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Log in');
  });

  test('admin route redirects when logged out (FR11)', async () => {
    const res = await request(app).get('/admin/events');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/login');
  });

  test('unknown route is 404', async () => {
    const res = await request(app).get('/nope');
    expect(res.status).toBe(404);
  });
});
