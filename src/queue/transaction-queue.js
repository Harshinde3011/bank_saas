import dotenv from "dotenv";
import { Queue } from "bullmq";
import connection from "../config/redis.js";

dotenv.config();

const transactionQueue = new Queue('transaction-processing', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: 100, 
    removeOnFail: 500
  },
});

export default transactionQueue;
