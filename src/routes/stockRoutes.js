import express from 'express';
import { getStockPrice } from '../controllers/stockController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { apiRateLimiter } from '../middlewares/rateLimiter.js';

const router = express.Router();

router.get('/:symbol', requireAuth, apiRateLimiter, getStockPrice);

export default router;
