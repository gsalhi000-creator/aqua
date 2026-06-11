const request = require('supertest');
const app = require('../server');

test('GET /api/status retourne 200', async () => {
  const res = await request(app).get('/api/status');
  expect(res.statusCode).toBe(200);
});