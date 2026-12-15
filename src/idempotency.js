const crypto = require('crypto');

function hashBody(body) {
  return crypto.createHash('sha256').update(JSON.stringify(body || {})).digest('hex');
}

// Wraps a route handler that performs a money movement.
//
// On a fresh key: calls handler(req, recordIdempotency) where recordIdempotency(statusCode, body)
// must be invoked *inside* the handler's own db.transaction(), so the balance change and the
// idempotency-key row commit atomically.
//
// On a replayed key: short-circuits and returns the stored response without re-running the handler.
function withIdempotency(db, route, handler) {
  return (req, res) => {
    const key = req.header('Idempotency-Key');
    if (!key) {
      return res.status(400).json({ error: 'Idempotency-Key header is required' });
    }

    const requestHash = hashBody(req.body);

    const existing = db
      .prepare('SELECT request_hash, status_code, response_body FROM idempotency_keys WHERE key = ? AND route = ?')
      .get(key, route);

    if (existing) {
      if (existing.request_hash !== requestHash) {
        return res.status(422).json({ error: 'Idempotency-Key was already used with a different request body' });
      }
      return res.status(existing.status_code).json(JSON.parse(existing.response_body));
    }

    const recordIdempotency = (statusCode, body) => {
      db.prepare(
        'INSERT INTO idempotency_keys (key, route, request_hash, status_code, response_body) VALUES (?, ?, ?, ?, ?)'
      ).run(key, route, requestHash, statusCode, JSON.stringify(body));
      return { statusCode, body };
    };

    try {
      const result = handler(req, recordIdempotency);
      return res.status(result.statusCode).json(result.body);
    } catch (err) {
      if (err.statusCode) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      throw err;
    }
  };
}

class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

module.exports = { withIdempotency, HttpError };
