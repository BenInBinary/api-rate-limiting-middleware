import { createClient } from 'redis';
import dotenv from 'dotenv';
dotenv.config();

const redisClient = createClient({
    url: process.env.REDIS_URL || 'redis://localhost:6379'
});

redisClient.on('error', (err) => console.error('Redis Client Error:', err));

// Auto-connect on import
(async () => {
    try {
        await redisClient.connect();
        console.log('Connected to Redis backend successfully.');
    } catch (err) {
        console.error('Could not connect to Redis. Make sure Redis server is running.', err);
    }
})();

export default redisClient;
