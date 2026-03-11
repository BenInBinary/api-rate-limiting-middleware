import request from 'supertest';
import app from '../index.js';
import pool from '../config/database.js';
import redisClient from '../config/redis.js';
import { initDB } from '../models/userModel.js';

// Random prefix to ensure isolated test runs
const testEmail = `testuser_${Date.now()}@example.com`;
const testPassword = 'password123';
let authToken = '';
const stockSymbol = 'AAPL';

beforeAll(async () => {
    // Wait for Redis connection to be fully ready before tests start
    if (!redisClient.isReady) {
        await redisClient.connect().catch(() => { });
    }
    // Initialize the DB schema
    await initDB();
});

afterAll(async () => {
    // Clean up test database records
    await pool.query('DELETE FROM users WHERE email = $1', [testEmail]);
    await pool.end();

    await redisClient.flushAll();
    await redisClient.quit();
});

describe('Production API Rate Limiter E2E Tests', () => {

    describe('1. Authentication Flow', () => {
        it('Should register a new user successfully', async () => {
            const res = await request(app)
                .post('/api/auth/register')
                .send({ email: testEmail, password: testPassword });

            expect(res.statusCode).toEqual(201);
            expect(res.body).toHaveProperty('message', 'User registered successfully');
        });

        it('Should login and retrieve a JWT token', async () => {
            const res = await request(app)
                .post('/api/auth/login')
                .send({ email: testEmail, password: testPassword });

            expect(res.statusCode).toEqual(200);
            expect(res.body).toHaveProperty('token');
            expect(res.body).toHaveProperty('tier', 'free'); // Defaults to free

            authToken = res.body.token; // Save token for subsequent requests
        });

        it('Should fail validation with bad email', async () => {
            const res = await request(app)
                .post('/api/auth/login')
                .send({ email: 'bad-email', password: testPassword });

            expect(res.statusCode).toEqual(400);
            expect(res.body.error).toBe('Validation failed');
        });
    });

    describe('2. Free Tier Rate Limiting', () => {
        it('Should successfully fetch stock price up to 5 times (Free limit)', async () => {
            for (let i = 0; i < 5; i++) {
                const res = await request(app)
                    .get(`/api/stocks/${stockSymbol}`)
                    .set('Authorization', `Bearer ${authToken}`);

                expect(res.statusCode).toEqual(200);
                expect(res.body.userTier).toBe('free');
            }
        });

        it('Should return 429 Too Many Requests on the 6th call', async () => {
            const res = await request(app)
                .get(`/api/stocks/${stockSymbol}`)
                .set('Authorization', `Bearer ${authToken}`);

            expect(res.statusCode).toEqual(429);
            expect(res.body.error).toBe('Rate limit exceeded');
            expect(res.headers['x-ratelimit-limit']).toBeDefined();
            expect(res.headers['x-ratelimit-remaining']).toBeDefined();
            expect(res.headers['x-ratelimit-reset']).toBeDefined();
        });
    });

    describe('3. Subscription Upgrade', () => {
        it('Should successfully upgrade to premium tier', async () => {
            const res = await request(app)
                .post('/api/subscriptions/checkout')
                .set('Authorization', `Bearer ${authToken}`)
                .send({ tier: 'premium' });

            expect(res.statusCode).toEqual(200);
            expect(res.body.message).toMatch(/Successfully subscribed to the premium tier/);
        });

        it('Should obtain a new token with premium role after upgrade', async () => {
            const res = await request(app)
                .post('/api/auth/login')
                .send({ email: testEmail, password: testPassword });

            expect(res.statusCode).toEqual(200);
            expect(res.body).toHaveProperty('tier', 'premium'); // Role is updated!

            authToken = res.body.token; // Update token to the premium one
        });
    });

    describe('4. Premium Tier Rate Limiting', () => {
        it('Should successfully blow past the free limit now (fetch 10 times)', async () => {
            for (let i = 0; i < 10; i++) {
                const res = await request(app)
                    .get(`/api/stocks/${stockSymbol}`)
                    .set('Authorization', `Bearer ${authToken}`);

                expect(res.statusCode).toEqual(200);
                expect(res.body.userTier).toBe('premium');
            }
            // If it reaches here without throwing an expect error, the test passes
        });
    });
});
