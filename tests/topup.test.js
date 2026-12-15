const request = require('supertest');
const { createDb } = require('../src/db');
const { createApp } = require('../src/app');

describe('topup', () => {
  let app;
  let walletId;

  beforeEach(async () => {
    app = createApp(createDb(':memory:'));
    const created = await request(app).post('/wallets').send({ owner: 'alice' });
    walletId = created.body.id;
  });

  test('increases balance and logs a transaction', async () => {
    const res = await request(app)
      .post(`/wallets/${walletId}/topup`)
      .set('Idempotency-Key', 'key-1')
      .send({ amount_cents: 500 });

    expect(res.status).toBe(200);
    expect(res.body.balance_cents).toBe(500);

    const history = await request(app).get(`/wallets/${walletId}/transactions`);
    expect(history.body).toHaveLength(1);
    expect(history.body[0]).toMatchObject({ type: 'topup', amount_cents: 500, wallet_id: walletId });
  });

  test('rejects missing Idempotency-Key', async () => {
    const res = await request(app).post(`/wallets/${walletId}/topup`).send({ amount_cents: 500 });
    expect(res.status).toBe(400);
  });

  test('rejects non-positive amount', async () => {
    const res = await request(app)
      .post(`/wallets/${walletId}/topup`)
      .set('Idempotency-Key', 'key-2')
      .send({ amount_cents: 0 });
    expect(res.status).toBe(400);
  });

  test('rejects non-integer amount', async () => {
    const res = await request(app)
      .post(`/wallets/${walletId}/topup`)
      .set('Idempotency-Key', 'key-3')
      .send({ amount_cents: 12.5 });
    expect(res.status).toBe(400);
  });

  test('404s for unknown wallet', async () => {
    const res = await request(app)
      .post('/wallets/999999/topup')
      .set('Idempotency-Key', 'key-4')
      .send({ amount_cents: 500 });
    expect(res.status).toBe(404);
  });
});
