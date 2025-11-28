# School Pickup Backend

Node.js + Express + PostgreSQL API for the school pickup app.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in your values.

3. Create PostgreSQL database and run `schema.sql` to create tables and seed test data.

4. Start server:

   ```bash
   node index.js
   ```

Server exposes:

- `GET /api/ping`
- `GET /api/db-test`
- `POST /api/auth/login`
- `GET /api/students/my`
- `POST /api/pickups`
- `GET /api/pickups/open`
