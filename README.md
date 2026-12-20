# Brew & Bean Cafe — Community Board API

Express + MongoDB (Mongoose) backend for Brew & Bean Cafe's community board, featuring `User`, `Post`, and `Reply` models, `bcrypt` password hashing, JWT authentication, route-protection middleware, and a database seed script.

## Tech Stack

- **Node.js** & **Express**
- **MongoDB** & **Mongoose**
- **bcryptjs** for bcrypt password hashing
- **jsonwebtoken** for JWT signing & verification
- **dotenv** & **cors**

## Project Structure

```text
src/
├── config/
│   └── db.js              # MongoDB connection via MONGODB_URI
├── middleware/
│   └── auth.js            # JWT verification (protect) & role guard (requireRole)
├── models/
│   ├── User.js            # User schema (name, email, hashed password, role, timestamps)
│   ├── Post.js            # Post schema (author, title, body, category, isPinned, timestamps)
│   └── Reply.js           # Reply schema (post, author, body, timestamps)
├── routes/
│   └── authRoutes.js      # /api/auth/signup, /api/auth/login, /api/auth/me
├── scripts/
│   └── seed.js            # Seeds sample customer and staff moderator users
├── app.js                 # Express app setup and middleware
└── server.js              # Entry point
```

## Setup

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment variables:**

   Copy `.env.example` to `.env` and update values as needed (local MongoDB or MongoDB Atlas URI):

   ```bash
   cp .env.example .env
   ```

   Required variables:
   - `PORT` — Server port (default `5000`)
   - `MONGODB_URI` — MongoDB connection string (e.g. `mongodb://127.0.0.1:27017/brew_and_bean`)
   - `JWT_SECRET` — Secret key used to sign and verify JWTs
   - `JWT_EXPIRES_IN` — Token lifetime (default `7d`)

3. **Seed sample users:**

   Ensure MongoDB is running, then run the seed script:

   ```bash
   npm run seed
   ```

   This inserts sample accounts (skipping any that already exist):
   - **Customer:** `maya@brewandbean.test` / `Password123!` (`role: "customer"`)
   - **Customer:** `jordan@brewandbean.test` / `Password123!` (`role: "customer"`)
   - **Staff Moderator:** `alex.staff@brewandbean.test` / `StaffPassword123!` (`role: "staff"`)

4. **Start the server:**

   ```bash
   npm run dev
   ```

   Or for production:

   ```bash
   npm start
   ```

## API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check |
| `POST` | `/api/auth/signup` | Public | Register a new customer (`name`, `email`, `password`) and return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate (`email`, `password`) and return JWT |
| `GET` | `/api/auth/me` | Bearer JWT | Protected test route returning the authenticated user's details |
