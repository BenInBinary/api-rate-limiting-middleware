import express from 'express';
import { subscribe } from '../controllers/subscriptionController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { validateRequest, schemas } from '../middlewares/validationMiddleware.js';

const router = express.Router();

router.post('/checkout', requireAuth, validateRequest(schemas.subscription), subscribe);

export default router;
