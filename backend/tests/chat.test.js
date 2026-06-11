const request = require('supertest');
const app = require('../server');

test('POST /api/chat retourne une réponse', async () => {
  const res = await request(app)
    .post('/api/chat')
    .send({ question: 'État du bassin 1 ?', historique: [] });
  expect(res.statusCode).toBe(200);
  expect(res.body).toHaveProperty('answer');
}, 10000);