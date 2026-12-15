const express = require('express');
const { isPositiveIntegerCents } = require('../lib/money');
const { withIdempotency, HttpError } = require('../idempotency');

function topupRouter(db) {
  const router = express.Router();

  router.post(
    '/wallets/:id/topup',
    withIdempotency(db, 'POST /wallets/:id/topup', (req, recordIdempotency) => {
      const id = Number(req.params.id);
      const { amount_cents: amountCents } = req.body || {};

      if (!Number.isInteger(id)) {
        throw new HttpError(400, 'invalid wallet id');
      }
      if (!isPositiveIntegerCents(amountCents)) {
        throw new HttpError(400, 'amount_cents must be a positive integer');
      }

      const topup = db.transaction(() => {
        const wallet = db.prepare('SELECT id FROM wallets WHERE id = ?').get(id);
        if (!wallet) {
          throw new HttpError(404, 'wallet not found');
        }

        db.prepare('UPDATE wallets SET balance_cents = balance_cents + ? WHERE id = ?').run(amountCents, id);

        db.prepare(
          'INSERT INTO transactions (wallet_id, type, amount_cents) VALUES (?, ?, ?)'
        ).run(id, 'topup', amountCents);

        const updatedWallet = db
          .prepare('SELECT id, owner, balance_cents, created_at FROM wallets WHERE id = ?')
          .get(id);

        return recordIdempotency(200, updatedWallet);
      });

      return topup();
    })
  );

  return router;
}

module.exports = { topupRouter };
