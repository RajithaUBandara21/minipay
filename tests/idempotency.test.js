const request = require('supertest');
const { createDb } = require('../src/db');
const { createApp } = require('../src/app');

describe('idempotency', () => {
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

  test('replaying the same key and body does not double-credit a topup', async () => {
    const first = await request(app)
      .post(`/wallets/${aliceId}/topup`)
      .set('Idempotency-Key', 'dup-key')
      .send({ amount_cents: 500 });
    const second = await request(app)
      .post(`/wallets/${aliceId}/topup`)
      .set('Idempotency-Key', 'dup-key')
      .send({ amount_cents: 500 });

    expect(first.body).toEqual(second.body);

    const wallet = await request(app).get(`/wallets/${aliceId}`);
    expect(wallet.body.balance_cents).toBe(500);

    const history = await request(app).get(`/wallets/${aliceId}/transactions`);
    expect(history.body).toHaveLength(1);
  });

  test('replaying the same key and body does not double-move a transfer', async () => {
    await request(app).post(`/wallets/${aliceId}/topup`).set('Idempotency-Key', 'seed').send({ amount_cents: 1000 });

    const body = { from_wallet_id: aliceId, to_wallet_id: bobId, amount_cents: 300 };
    const first = await request(app).post('/transfers').set('Idempotency-Key', 'dup-transfer').send(body);
    const second = await request(app).post('/transfers').set('Idempotency-Key', 'dup-transfer').send(body);

    expect(first.body).toEqual(second.body);

    const alice = await request(app).get(`/wallets/${aliceId}`);
    const bob = await request(app).get(`/wallets/${bobId}`);
    expect(alice.body.balance_cents).toBe(700);
    expect(bob.body.balance_cents).toBe(300);
  });

  test('same key with a different body is rejected', async () => {
    await request(app)
      .post(`/wallets/${aliceId}/topup`)
      .set('Idempotency-Key', 'reused-key')
      .send({ amount_cents: 500 });

    const res = await request(app)
      .post(`/wallets/${aliceId}/topup`)
      .set('Idempotency-Key', 'reused-key')
      .send({ amount_cents: 999 });

    expect(res.status).toBe(422);
  });
});
