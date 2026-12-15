const request = require('supertest');
const { createDb } = require('../src/db');
const { createApp } = require('../src/app');

describe('transaction history', () => {
  let app;
  let aliceId;
  let bobId;

  beforeEach(async () => {
    app = createApp(createDb(':memory:'));
    const alice = await request(app).post('/wallets').send({ owner: 'alice' });
    aliceId = alice.body.id;
    const bob = await request(app).post('/wallets').send({ owner: 'bob' });
    bobId = bob.body.id;
  });

  test('returns rows newest-first after topups and transfers', async () => {
    await request(app).post(`/wallets/${aliceId}/topup`).set('Idempotency-Key', 'h1').send({ amount_cents: 1000 });
    await request(app).post(`/wallets/${aliceId}/topup`).set('Idempotency-Key', 'h2').send({ amount_cents: 200 });
    await request(app)
      .post('/transfers')
      .set('Idempotency-Key', 'h3')
      .send({ from_wallet_id: aliceId, to_wallet_id: bobId, amount_cents: 500 });

    const res = await request(app).get(`/wallets/${aliceId}/transactions`);
    expect(res.status).toBe(200);
    expect(res.body.map((t) => t.type)).toEqual(['transfer_out', 'topup', 'topup']);
    expect(res.body.map((t) => t.amount_cents)).toEqual([500, 200, 1000]);
  });

  test('404s for unknown wallet', async () => {
    const res = await request(app).get('/wallets/999999/transactions');
    expect(res.status).toBe(404);
  });

  test('returns empty list for a wallet with no activity', async () => {
    const res = await request(app).get(`/wallets/${bobId}/transactions`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});
