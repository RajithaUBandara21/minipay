const request = require('supertest');
const { createDb } = require('../src/db');
const { createApp } = require('../src/app');

describe('transfer', () => {
  let app;
  let aliceId;
  let bobId;

  beforeEach(async () => {
    app = createApp(createDb(':memory:'));
    const alice = await request(app).post('/wallets').send({ owner: 'alice' });
    aliceId = alice.body.id;
    const bob = await request(app).post('/wallets').send({ owner: 'bob' });
    bobId = bob.body.id;

    await request(app)
      .post(`/wallets/${aliceId}/topup`)
      .set('Idempotency-Key', 'seed-alice')
      .send({ amount_cents: 1000 });
  });

  test('moves funds and writes both ledger rows', async () => {
    const res = await request(app)
      .post('/transfers')
      .set('Idempotency-Key', 'transfer-1')
      .send({ from_wallet_id: aliceId, to_wallet_id: bobId, amount_cents: 300 });

    expect(res.status).toBe(200);
    expect(res.body.from_wallet.balance_cents).toBe(700);
    expect(res.body.to_wallet.balance_cents).toBe(300);

    const aliceHistory = await request(app).get(`/wallets/${aliceId}/transactions`);
    const bobHistory = await request(app).get(`/wallets/${bobId}/transactions`);

    expect(aliceHistory.body[0]).toMatchObject({ type: 'transfer_out', amount_cents: 300, counterparty_wallet_id: bobId });
    expect(bobHistory.body[0]).toMatchObject({ type: 'transfer_in', amount_cents: 300, counterparty_wallet_id: aliceId });
    expect(aliceHistory.body[0].transfer_group_id).toBe(bobHistory.body[0].transfer_group_id);
  });

  test('rejects insufficient balance without changing state', async () => {
    const res = await request(app)
      .post('/transfers')
      .set('Idempotency-Key', 'transfer-2')
      .send({ from_wallet_id: aliceId, to_wallet_id: bobId, amount_cents: 999999 });

    expect(res.status).toBe(422);

    const alice = await request(app).get(`/wallets/${aliceId}`);
    const bob = await request(app).get(`/wallets/${bobId}`);
    expect(alice.body.balance_cents).toBe(1000);
    expect(bob.body.balance_cents).toBe(0);
  });

  test('rejects transfer to the same wallet', async () => {
    const res = await request(app)
      .post('/transfers')
      .set('Idempotency-Key', 'transfer-3')
      .send({ from_wallet_id: aliceId, to_wallet_id: aliceId, amount_cents: 100 });
    expect(res.status).toBe(400);
  });

  test('404s for unknown to_wallet_id', async () => {
    const res = await request(app)
      .post('/transfers')
      .set('Idempotency-Key', 'transfer-4')
      .send({ from_wallet_id: aliceId, to_wallet_id: 999999, amount_cents: 100 });
    expect(res.status).toBe(404);
  });

  test('requires Idempotency-Key', async () => {
    const res = await request(app)
      .post('/transfers')
      .send({ from_wallet_id: aliceId, to_wallet_id: bobId, amount_cents: 100 });
    expect(res.status).toBe(400);
  });
});
