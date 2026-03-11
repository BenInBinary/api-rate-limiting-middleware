export const CREATE_USERS_TABLE = `
  CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  );
`;

export const CREATE_SUBSCRIPTIONS_TABLE = `
  CREATE TABLE IF NOT EXISTS subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    tier VARCHAR(50) NOT NULL CHECK (tier IN ('free', 'premium')),
    status VARCHAR(50) DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE
  );
`;

export const INSERT_USER = `
  INSERT INTO users (email, password_hash) 
  VALUES ($1, $2) 
  RETURNING id, email, created_at;
`;

export const GET_USER_BY_EMAIL = `
  SELECT id, email, password_hash, created_at FROM users WHERE email = $1;
`;

export const GET_USER_BY_ID = `
  SELECT id, email, created_at FROM users WHERE id = $1;
`;

export const GET_ACTIVE_SUBSCRIPTION = `
  SELECT tier FROM subscriptions 
  WHERE user_id = $1 AND status = 'active' AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP)
  ORDER BY created_at DESC LIMIT 1;
`;

export const INSERT_SUBSCRIPTION = `
  INSERT INTO subscriptions (user_id, tier, status, expires_at)
  VALUES ($1, $2, 'active', CURRENT_TIMESTAMP + INTERVAL '30 days')
  RETURNING id, tier, status, expires_at;
`;
