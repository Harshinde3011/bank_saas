import pool from "../config/db.js"
import logger from '../utils/logger.js';

async function processTransaction(transaction, accountId) {
  const { id: externalId, amount, type, description, date: transactionDate } = transaction;

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const insertResult = await client.query(
      `INSERT INTO transactions
         (external_transaction_id, account_id, amount, type, description, transaction_date)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (external_transaction_id) DO NOTHING`,
      [
        externalId,
        accountId,
        amount,
        type,
        description || null,
        transactionDate
      ]
    );

    if (insertResult.rowCount === 0) {
      await client.query('ROLLBACK');
      logger.info('Duplicate transaction skipped (idempotency)', {
        externalId,
        accountId,
      });
      return { skipped: true, externalId };
    }

    const ledgerResult = await client.query(
      `SELECT id, balance
       FROM ledger_accounts
       WHERE id = $1
       FOR UPDATE`,
      [accountId]
    );

    if (ledgerResult.rows.length === 0) {
      throw new Error(`Ledger account not found: ${accountId}`);
    }

    const currentBalance = parseFloat(ledgerResult.rows[0].balance);

    let newBalance;
    if (type == 'credit') {
      newBalance = parseFloat((currentBalance + amount).toFixed(2));
    } else {
      newBalance = parseFloat((currentBalance - amount).toFixed(2));
    }

    console.log("newBalance: ", newBalance);
    
    await client.query(
      `UPDATE ledger_accounts
       SET balance = $1,last_updated = NOW()
       WHERE  id = $2`,
      [newBalance, accountId]
    );

    await client.query('COMMIT');

    return { skipped: false, externalId, newBalance };

  } catch (err) {
    await client.query('ROLLBACK');
    logger.error('Transaction processing failed — rolled back', err.message);
    throw err;

  } finally {
    client.release();
  }
}

export default processTransaction;
