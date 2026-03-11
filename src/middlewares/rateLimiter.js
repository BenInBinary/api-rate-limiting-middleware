import rateLimit from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import redisClient from '../config/redis.js';

const getLimitForUser = (user) => {
    if (!user) return 0;
    return user.role === 'premium'
        ? parseInt(process.env.RATE_LIMIT_PREMIUM) || 100
        : parseInt(process.env.RATE_LIMIT_FREE) || 5;
};

const createLimiter = () => rateLimit({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 60 * 1000,

    limit: (req) => getLimitForUser(req.user),

    // Identify user by unique database ID instead of IP to avoid NAT/VPN issues
    keyGenerator: (req) => {
        return `rate-limit:${req.user.id}`;
    },

    message: (req, res) => {
        const limit = getLimitForUser(req.user);
        return {
            error: 'Rate limit exceeded',
            message: `You can make up to ${limit} requests per minute in your current tier. Please try again later.`
        };
    },

    store: new RedisStore({
        sendCommand: (...args) => redisClient.sendCommand(args),
    }),
});

export const apiRateLimiter = createLimiter();
