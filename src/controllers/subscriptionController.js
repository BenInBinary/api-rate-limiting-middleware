import pool from '../config/database.js';
import { INSERT_SUBSCRIPTION, GET_ACTIVE_SUBSCRIPTION } from '../data/queries.js';

export const subscribe = async (req, res) => {
    // In a real application, this endpoint would redirect to a Stripe checkout session
    // and a separate Stripe Webhook endpoint would handle the actual database insertion
    // once the payment is confirmed.

    // For this demonstration, we will directly "purchase" the subscription
    const userId = req.user.id;
    const { tier } = req.body;

    try {
        // Check if user already has an active subscription
        const activeSub = await pool.query(GET_ACTIVE_SUBSCRIPTION, [userId]);

        if (activeSub.rows.length > 0 && activeSub.rows[0].tier === tier) {
            return res.status(400).json({ error: `You already have an active ${tier} subscription.` });
        }

        // Create new subscription (mocks a successful payment)
        const result = await pool.query(INSERT_SUBSCRIPTION, [userId, tier]);
        const subscription = result.rows[0];

        res.status(200).json({
            message: `Successfully subscribed to the ${tier} tier! Note: You will need to log in again to receive a new Token with updated privileges.`,
            subscription
        });

    } catch (error) {
        console.error("Subscription error:", error);
        res.status(500).json({ error: 'Internal server error while processing subscription' });
    }
};
