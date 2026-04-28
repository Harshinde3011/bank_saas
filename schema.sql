-- schema.sql

-- Ledger accounts
CREATE TABLE ledger_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL,
  account_number VARCHAR(64) NOT NULL,
  balance  DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (client_id, account_number)
);

-- Transactions
CREATE TABLE IF NOT EXISTS transactions (
  id  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  external_transaction_id VARCHAR(128) NOT NULL UNIQUE,
  account_id UUID NOT NULL REFERENCES ledger_accounts(id),
  amount DECIMAL(15,2) NOT NULL,
  type VARCHAR(10) NOT NULL CHECK (type IN ('credit', 'debit')),
  description TEXT,
  transaction_date TIMESTAMPTZ NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_transactions_account_id
  ON transactions (account_id);

CREATE UNIQUE INDEX idx_transactions_external_id
  ON transactions (external_transaction_id);
