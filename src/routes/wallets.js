const express = require('express');

function walletsRouter(db) {
  const router = express.Router();

  router.post('/wallets', (req, res) => {
    const { owner } = req.body || {};
    if (typeof owner !== 'string' || owner.trim().length === 0) {
      return res.status(400).json({ error: 'owner is required' });
    }

    const result = db
      .prepare('INSERT INTO wallets (owner) VALUES (?)')
      .run(owner.trim());

    const wallet = db
      .prepare('SELECT id, owner, balance_cents, created_at FROM wallets WHERE id = ?')
      .get(result.lastInsertRowid);

    res.status(201).json(wallet);
  });

  router.get('/wallets/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'invalid wallet id' });
    }

    const wallet = db
      .prepare('SELECT id, owner, balance_cents, created_at FROM wallets WHERE id = ?')
      .get(id);

    if (!wallet) {
      return res.status(404).json({ error: 'wallet not found' });
    }

    res.json(wallet);
  });

  router.get('/wallets/:id/balance', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'invalid wallet id' });
    }

    const wallet = db
      .prepare('SELECT id, balance_cents FROM wallets WHERE id = ?')
      .get(id);

    if (!wallet) {
      return res.status(404).json({ error: 'wallet not found' });
    }

    res.json(wallet);
  });

  return router;
}

module.exports = { walletsRouter };
