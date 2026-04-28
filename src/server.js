import express from "express";
import dotenv from "dotenv";
import logger from "./utils/logger.js";
import apiRoute from "./routes/transaction-route.js"

dotenv.config();

const app  = express();
const PORT = process.env.PORT || 3000;

// app.use(express.raw({ type: 'application/json', limit: '50mb' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api', apiRoute);

app.listen(PORT, () => {
  console.log(`Webhook receiver listening on port ${PORT}`);
});
