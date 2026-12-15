const express = require('express');

function transactionsRouter(db) {
  const router = express.Router();

  router.get('/wallets/:id/transactions', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'invalid wallet id' });
    }

    const wallet = db.prepare('SELECT id FROM wallets WHERE id = ?').get(id);
    if (!wallet) {
      return res.status(404).json({ error: 'wallet not found' });
    }

    const transactions = db
      .prepare(
        `SELECT id, wallet_id, type, amount_cents, counterparty_wallet_id, transfer_group_id, created_at
         FROM transactions WHERE wallet_id = ? ORDER BY id DESC`
      )
      .all(id);

    res.json(transactions);
  });

  return router;
}

module.exports = { transactionsRouter };
