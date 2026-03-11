import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDB } from './models/userModel.js';
import userRoutes from './routes/userRoutes.js';
import stockRoutes from './routes/stockRoutes.js';
import subscriptionRoutes from './routes/subscriptionRoutes.js';

// The redis client initializes itself on import
import './config/redis.js';

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Serve static UI files
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use(express.static(path.join(__dirname, '../public')));

// Routes
app.use('/api', userRoutes);
app.use('/api/stocks', stockRoutes);
app.use('/api/subscriptions', subscriptionRoutes);

// Basic health check
app.get('/', (req, res) => {
    res.json({ message: 'API Rate Limiting Service is Running' });
});

const PORT = process.env.PORT || 3000;

if (process.env.NODE_ENV !== 'test') {
    app.listen(PORT, async () => {
        console.log(`Server running on port ${PORT}`);
        await initDB(); // Initialize PostgreSQL tables
    });
}

export default app;
