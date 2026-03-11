import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../config/database.js';
import { INSERT_USER, GET_USER_BY_EMAIL, GET_ACTIVE_SUBSCRIPTION } from '../data/queries.js';

export const register = async (req, res) => {
    const { email, password } = req.body;

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        // User registration now only creates the core account (no direct role assignment)
        const result = await pool.query(INSERT_USER, [email, hashedPassword]);
        const newUser = result.rows[0];
        res.status(201).json({ message: 'User registered successfully', user: newUser });
    } catch (error) {
        if (error.code === '23505') { // unique violation in pg
            return res.status(409).json({ error: 'Email already exists' });
        }
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const login = async (req, res) => {
    const { email, password } = req.body;

    try {
        const result = await pool.query(GET_USER_BY_EMAIL, [email]);
        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const user = result.rows[0];
        const isMatch = await bcrypt.compare(password, user.password_hash);

        if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });

        // Query the separate subscriptions table to determine the user's current tier
        const subResult = await pool.query(GET_ACTIVE_SUBSCRIPTION, [user.id]);
        const currentTier = subResult.rows.length > 0 ? subResult.rows[0].tier : 'free';

        const token = jwt.sign(
            { id: user.id, role: currentTier },
            process.env.JWT_SECRET || 'supersecret',
            { expiresIn: '1d' }
        );

        res.json({ message: 'Login successful', token, tier: currentTier });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
};
