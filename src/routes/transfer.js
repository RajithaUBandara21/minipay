const express = require('express');
const crypto = require('crypto');
const { isPositiveIntegerCents } = require('../lib/money');
const { withIdempotency, HttpError } = require('../idempotency');

function transferRouter(db) {
  const router = express.Router();

  router.post(
    '/transfers',
    withIdempotency(db, 'POST /transfers', (req, recordIdempotency) => {
      const { from_wallet_id: fromId, to_wallet_id: toId, amount_cents: amountCents } = req.body || {};

      if (!Number.isInteger(fromId) || !Number.isInteger(toId)) {
        throw new HttpError(400, 'from_wallet_id and to_wallet_id are required integers');
      }
      if (fromId === toId) {
        throw new HttpError(400, 'cannot transfer to the same wallet');
      }
      if (!isPositiveIntegerCents(amountCents)) {
        throw new HttpError(400, 'amount_cents must be a positive integer');
      }

      const transfer = db.transaction(() => {
        const fromWallet = db.prepare('SELECT id, balance_cents FROM wallets WHERE id = ?').get(fromId);
        if (!fromWallet) {
          throw new HttpError(404, 'from_wallet_id not found');
        }
        const toWallet = db.prepare('SELECT id, balance_cents FROM wallets WHERE id = ?').get(toId);
        if (!toWallet) {
          throw new HttpError(404, 'to_wallet_id not found');
        }
        if (fromWallet.balance_cents < amountCents) {
          throw new HttpError(422, 'insufficient balance');
        }

        const transferGroupId = crypto.randomUUID();

        db.prepare('UPDATE wallets SET balance_cents = balance_cents - ? WHERE id = ?').run(amountCents, fromId);
        db.prepare('UPDATE wallets SET balance_cents = balance_cents + ? WHERE id = ?').run(amountCents, toId);

        db.prepare(
          'INSERT INTO transactions (wallet_id, type, amount_cents, counterparty_wallet_id, transfer_group_id) VALUES (?, ?, ?, ?, ?)'
        ).run(fromId, 'transfer_out', amountCents, toId, transferGroupId);

        db.prepare(
          'INSERT INTO transactions (wallet_id, type, amount_cents, counterparty_wallet_id, transfer_group_id) VALUES (?, ?, ?, ?, ?)'
        ).run(toId, 'transfer_in', amountCents, fromId, transferGroupId);

        const updatedFrom = db
          .prepare('SELECT id, owner, balance_cents, created_at FROM wallets WHERE id = ?')
          .get(fromId);
        const updatedTo = db
          .prepare('SELECT id, owner, balance_cents, created_at FROM wallets WHERE id = ?')
          .get(toId);

        return recordIdempotency(200, { from_wallet: updatedFrom, to_wallet: updatedTo });
      });

      return transfer();
    })
  );

  return router;
}

module.exports = { transferRouter };
