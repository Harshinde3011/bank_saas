import { Router } from "express";
import * as transactionController from "../controller/transaction-controller.js"

const _router = Router();

_router.post('/webhook', transactionController.handleWebhook)

export default _router;