const express = require('express');
const { walletsRouter } = require('./routes/wallets');
const { topupRouter } = require('./routes/topup');
const { transferRouter } = require('./routes/transfer');
const { transactionsRouter } = require('./routes/transactions');

function createApp(db) {
  const app = express();
  app.use(express.json());

  app.use(walletsRouter(db));
  app.use(topupRouter(db));
  app.use(transferRouter(db));
  app.use(transactionsRouter(db));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    res.status(500).json({ error: 'internal server error' });
  });

  return app;
}

module.exports = { createApp };
