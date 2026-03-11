import pool from '../config/database.js';
import { CREATE_USERS_TABLE, CREATE_SUBSCRIPTIONS_TABLE } from '../data/queries.js';

export const initDB = async () => {
    try {
        await pool.query(CREATE_USERS_TABLE);
        await pool.query(CREATE_SUBSCRIPTIONS_TABLE);
        console.log("Database tables initialized successfully.");
    } catch (error) {
        console.error("Error initializing tables:", error);
    }
};
