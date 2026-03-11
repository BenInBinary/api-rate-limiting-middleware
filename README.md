# API Rate Limiting Middleware

A scalable Node.js Express application implementing rate-limiting middleware for a mock Stock Price API. To demonstrate production-grade concerns while keeping the core focused, I chose a Redis-backed rate limiting approach alongside JSON Web Tokens (JWT).

*(Core rate-limiting middleware is standalone and meets all assignment requirements. Optional extras: interactive dashboard at `/` + minimal auth endpoints for frictionless testing.)*

## 📝 Problem & Solution
The core requirement is to rate-limit a Stock API. While an in-memory counter (`let hits = {}`) fulfills the basic requirement, it drops all limits on server restart and cannot be load-balanced across multiple Node instances.

Rejecting requests in Redis intercepts traffic early, saving the Node event loop, while JWTs allow the middleware to read a user's subscription tier statelessly.

---

## 🚦 Architectural Choices

1. **Redis Store:** Enforces global rate limits across the entire application stack.
2. **PostgreSQL:** Handles relational schematic validation for users and subscription tiers.
3. **Fixed Window Algorithm:** `express-rate-limit` utilizes a fixed-window counter. I considered sliding-window-log and token-bucket approaches, but chose fixed-window for the maturity of the library and its simplicity for this assignment.
4. **Header Transparency:** Upon rejection (`HTTP 429`), the middleware attaches standard visibility headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset`.

---

## 🛠️ Setup Instructions (Docker)

The application and its databases are completely containerized for instant evaluation.

### Prerequisites
*   [Docker Desktop](https://www.docker.com/products/docker-desktop/) running.

### 1. Build and Run
Open a terminal in the root directory and execute:
```bash
docker-compose up --build -d
```

### 2. Testing the APIs
You can test the rate limits automatically or interactively. 

*   **Interactive Dashboard (Recommended):** Open [http://localhost:3000/](http://localhost:3000/). The UI handles Auth headers automatically and includes a "Stress Test" button to visually demonstrate hitting the 5-request limit.
*   **Automated Tests:** Run the Jest/Supertest suite locally: `npm install && npm run test`.

*(View live Redis keys populating during tests via the bundled [Redis Insight GUI](http://localhost:8001/))*

---

## 📍 Endpoints

### Core Feature
*   `GET /api/stocks/:symbol`
    *   **Limits:** 5 req/min (Free) or 100 req/min (Premium). 
    *   **Behavior:** Requires Bearer JWT. Valid requests yield `HTTP 200 OK`. Surpassed limits yield `HTTP 429 Too Many Requests`.

### Supporting Setup 
*   `POST /api/auth/register` (Requires `email`, `password`)
*   `POST /api/auth/login` (Returns JWT)
*   `POST /api/subscriptions/checkout` (Instantly mocks a Stripe webhook by upgrading a user to "Premium" so the 100 req/min tier can be tested).

---

## 📈 Trade-offs
*   **Boundary Bursts:** Considered sliding-window-log for better burst fairness but prioritized `express-rate-limit`'s battle-tested implementation and assignment time constraints. 
*   **Dependencies:** No external dependencies beyond the core `express` ecosystem (`express-rate-limit`, `rate-limit-redis`), required database drivers (`pg`, `redis`), and standard authentication libraries (`jsonwebtoken`, `bcrypt`).
*   **Mock Data:** Focused purely on string return performance; no actual external financial API integrations are executed so that Redis latency can be isolated for assessment.
