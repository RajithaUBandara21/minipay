const request = require('supertest');
const { createDb } = require('../src/db');
const { createApp } = require('../src/app');

describe('wallets', () => {
  let app;

  beforeEach(() => {
    app = createApp(createDb(':memory:'));
  });

  test('creates a wallet with zero balance', async () => {
    const res = await request(app).post('/wallets').send({ owner: 'alice' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ owner: 'alice', balance_cents: 0 });
    expect(res.body.id).toBeDefined();
  });

  test('rejects wallet creation without owner', async () => {
    const res = await request(app).post('/wallets').send({});
    expect(res.status).toBe(400);
  });

  test('gets a wallet by id', async () => {
    const created = await request(app).post('/wallets').send({ owner: 'bob' });
    const res = await request(app).get(`/wallets/${created.body.id}`);
    expect(res.status).toBe(200);
    expect(res.body.owner).toBe('bob');
  });

  test('404s for unknown wallet id', async () => {
    const res = await request(app).get('/wallets/999999');
    expect(res.status).toBe(404);
  });
});
