import dotenv from 'dotenv'
import pkg from "pg";
const { Pool } = pkg;
import logger from '../utils/logger.js';

dotenv.config();

const pool = new Pool({
  host:     process.env.DB_HOST,
  port:     Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user:     process.env.DB_USER,
  password: process.env.DB_PASSWORD
});

pool.on('error', (err) => {
  logger.error('Unexpected PostgreSQL pool error', { error: err.message });
});

export default pool;
