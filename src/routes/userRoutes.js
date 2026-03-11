import express from 'express';
import { register, login } from '../controllers/userController.js';
import { validateRequest, schemas } from '../middlewares/validationMiddleware.js';

const router = express.Router();

router.post('/auth/register', validateRequest(schemas.auth), register);
router.post('/auth/login', validateRequest(schemas.auth), login);

export default router;
