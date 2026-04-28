import dotenv from "dotenv"
import rateLimiter from "../utils/rateLimiter.js";
import logger from "../utils/logger.js";
import axios from "axios"

dotenv.config();

const BASE_URL = process.env.BANKING_API_BASE_URL;
const API_KEY  = process.env.BANKING_API_KEY;

async function getTransactionDetails(transactionId) {
  return rateLimiter.schedule(async () => {
    logger.debug('Fetching transaction details from banking API', { transactionId });

    const headers = {
      'accept': 'application/json',
      'content-type': 'application/json',
      'Authorization': process.env.BANKING_API_KEY
    }

    const url = `${BASE_URL}/transactions/${transactionId}`;

    let config = {
      method: 'get',
      url: url,
      headers: headers
    };

    try {
      const data = await axios.request(config);
      return data;
    } catch (error) {
      logger.error(`error while fetching data for ${transactionId} from external bankApi`);
    }
  });
}

export default getTransactionDetails;
