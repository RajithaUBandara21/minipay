# MiniPay – wallet API (practice project)

## Stack
Node.js, Express, better-sqlite3, Jest + supertest for tests.

## Commands
- Run: npm start
- Test: npm test

## Money rules (MUST follow)
- Store money as INTEGER cents. Never use float for money.
- Every balance change happens inside a DB transaction.
- A balance must never go negative.
- POST endpoints that move money require an Idempotency-Key header.
- Every money movement is written to a transactions table (append-only, never update/delete).

## Security
- Never read or edit .env files.
- Use parameterised SQL only.
- No real customer data in tests.


## Workflow
- Write or update tests for every change.
- Keep changes small; explain what you changed.