# Bank Statement Analysis SaaS — Backend

B2B SaaS backend that automates bank statement analysis and financial ledger management for accounting firms.

---

## Project Structure

```
bank-saas/
├── schema.sql
├── .env.example
├── package.json
└── src/
    ├── config/
    │   ├── db.js                 # PostgreSQL connection pool
    │   └── redis.js              # Redis connection for BullMQ
    ├── controller/
    │   └── transaction-controller.js  # Webhook validation and enqueue logic
    ├── queue/
    │   └── transaction-queue.js  # BullMQ queue configuration
    ├── routes/
    │   └── transaction-route.js  # Express route wiring
    ├── services/
    │   ├── bankingApiClient.js   # Third-party banking API client (rate-limited)
    │   └── transactionProcessor.js  # Idempotency and ledger update logic
    ├── utils/
    │   ├── logger.js            # Winston logger
    │   └── rateLimiter.js       # Bottleneck rate limiter (50 req/sec)
    ├── server.js                # Express webhook receiver
    └── worker/
        └── worker.js            # BullMQ worker process
```

---

## How It Works

1. A webhook is received at `POST /api/webhook`.
2. `src/controller/transaction-controller.js` validates the request body and ensures `account_id` and `transactions` exist.
3. Transactions are chunked into batches of up to 500 and each batch is enqueued as a BullMQ job in Redis.
4. `src/worker/worker.js` consumes jobs from the `transaction-processing` queue.
5. For each transaction in the job:
   - the worker may fetch missing details from the banking API via `src/services/bankingApiClient.js`
   - it calls `src/services/transactionProcessor.js` to save the transaction and update the ledger
6. `transactionProcessor.js` performs an atomic database transaction:
   - insert the transaction into `transactions`
   - if the external transaction already exists, skip it
   - lock the ledger account row in `ledger_accounts` with `FOR UPDATE`
   - calculate the new balance and update `ledger_accounts`
7. The result is a consistent ledger balance plus a complete transaction history.

---

## Setup & Run

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env with your DB, Redis, and API credentials
```

### 3. Set up PostgreSQL database
```bash
psql -U postgres -d bank_saas -f schema.sql
```

### 4. Start Redis (required for BullMQ queue)
```bash
# Using Docker:
docker run -d -p 6379:6379 redis:7
```

### 5. Start the webhook receiver
```bash
node src/server.js
```

### 6. Start the worker (in a separate terminal)
```bash
node src/worker/worker.js
```

---

## Key Design Decisions

| Requirement | Solution |
|---|---|
| Large incoming payloads | Chunked into jobs of 500 transactions using BullMQ |
| Duplicate transactions | `INSERT ... ON CONFLICT DO NOTHING` on `external_transaction_id` |
| External API rate limits | Bottleneck limiter in `src/utils/rateLimiter.js` |
| Ledger consistency | `SELECT ... FOR UPDATE` + DB transaction commit/rollback |
| Transaction history | Separate `transactions` table for audit trail |

---

## Dependencies

| Package | Purpose |
|---|---|
| `express` | Webhook HTTP server |
| `bullmq` | Redis-backed job queue |
| `bottleneck` | Rate limiter (50 req/sec) |
| `pg` | PostgreSQL client |
| `winston` | Structured logging |
| `dotenv` | Environment variable management |
