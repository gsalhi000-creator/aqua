const request = require('supertest');
const app = require('../server');

test('GET /api/data retourne les bassins', async () => {
  const res = await request(app).get('/api/data');
  expect(res.statusCode).toBe(200);
  expect(res.body).toHaveProperty('bassins');
});