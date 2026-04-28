import transactionQueue from "../queue/transaction-queue.js"
import logger from "../utils/logger.js"

export async function handleWebhook(req, res){
  const { account_id, transactions } = req.body;

  console.log("account_id: ", account_id);
  
  if (!account_id || !Array.isArray(transactions) || transactions.length === 0) {
    logger.warn('Webhook rejected — missing required fields', { account_id });
    return res.status(400).json({ error: 'Missing account_id or transactions array' });
  }

  logger.info('Webhook received', {
    account_id,
    transaction_count: transactions.length,
  });

  const CHUNK_SIZE = 500;
  const chunks = chunkArray(transactions, CHUNK_SIZE);

  const jobs = chunks.map((chunk, index) => ({
    name: 'process-transactions',
    data: { account_id, transactions: chunk, chunk_index: index },
  }));

  await transactionQueue.addBulk(jobs);

  logger.info('Jobs enqueued', {
    account_id,
    chunks_enqueued: chunks.length,
    total_transactions: transactions.length,
  });

  return res.status(200).json({
    message: 'Webhook received',
    chunks_enqueued: chunks.length,
  });
}

function chunkArray(arr, size) {
  const chunks = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}