const request = require('supertest');
const { createDb } = require('../src/db');
const { createApp } = require('../src/app');

describe('GET /wallets/:id/balance', () => {
  let app;

  beforeEach(() => {
    app = createApp(createDb(':memory:'));
  });

  test('returns the balance in cents for an existing wallet', async () => {
    const created = await request(app).post('/wallets').send({ owner: 'alice' });

    const res = await request(app).get(`/wallets/${created.body.id}/balance`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: created.body.id, balance_cents: 0 });
  });

  test('reflects balance after a topup', async () => {
    const created = await request(app).post('/wallets').send({ owner: 'bob' });

    await request(app)
      .post(`/wallets/${created.body.id}/topup`)
      .set('Idempotency-Key', 'key-1')
      .send({ amount_cents: 500 });

    const res = await request(app).get(`/wallets/${created.body.id}/balance`);

    expect(res.status).toBe(200);
    expect(res.body.balance_cents).toBe(500);
  });

  test('404s for unknown wallet id', async () => {
    const res = await request(app).get('/wallets/999999/balance');
    expect(res.status).toBe(404);
  });

  test('400s for a non-numeric wallet id', async () => {
    const res = await request(app).get('/wallets/not-a-number/balance');
    expect(res.status).toBe(400);
  });
});
