import dotenv from "dotenv";
import { Worker } from "bullmq";
import connection from "../config/redis.js";
import processTransaction from '../services/transactionProcessor.js';
import getTransactionDetails from "../services/bankingApiClient.js";
import logger from "../utils/logger.js";

dotenv.config();
const CONCURRENCY = 5;

const worker = new Worker(
  'transaction-processing',
  async (job) => {
    const { account_id, transactions, chunk_index } = job.data;

    logger.info('Worker picked up job', {
      jobId: job.id,
      account_id,
      chunk_index,
      transaction_count: transactions.length,
    });

    let processed = 0;
    let skipped   = 0;
    let failed    = 0;

    for (const transaction of transactions) {
      try {
        let newTransaction = transaction;
        
        if (!newTransaction.amount || !newTransaction.type) {
          logger.debug('Fetching missing transaction details', {
            externalId: newTransaction.id,
          });
          newTransaction = await getTransactionDetails(transaction.id);
        }

        const result = await processTransaction(newTransaction, account_id);

        if (result.skipped) {
          skipped++;
        } else {
          processed++;
        }

      } catch (err) {
        failed++;
        logger.error('Failed to process transaction', {
          jobId: job.id,
          account_id,
          error: err.message,
        });
      }
    }

    const summary = { processed, skipped, failed, total: transactions.length };

    logger.info('Job complete', {
      jobId: job.id,
      account_id,
      chunk_index,
      ...summary,
    });

    return summary;
  },
  {
    connection,
    concurrency: CONCURRENCY,
  }
);

worker.on('completed', (job, result) => {
  logger.info('Job completed successfully', {
    jobId: job.id,
    account_id: job.data.account_id
  });
});

worker.on('failed', (job, err) => {
  logger.error('Job failed', {
    jobId: job.id,
    account_id: job.data?.account_id,
    error: err.message,
  });
});

worker.on('error',(err) => {
  logger.error('Worker encountered an error', { error: err.message });
});

console.log("Worker started...");
