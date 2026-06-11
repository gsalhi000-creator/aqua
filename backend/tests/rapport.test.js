const request = require('supertest');
const app = require('../server');

test('GET /api/rapport retourne un rapport', async () => {
  const res = await request(app).get('/api/rapport');
  expect(res.statusCode).toBe(200);
  expect(res.body).toHaveProperty('rapport');
  expect(res.body).toHaveProperty('genere_le');
});