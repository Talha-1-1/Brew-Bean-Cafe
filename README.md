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
│   ├── authRoutes.js      # /api/auth/signup, /api/auth/login, /api/auth/me
│   ├── postRoutes.js      # /api/posts CRUD + staff /hide moderation route
│   └── replyRoutes.js     # /api/posts/:postId/replies nested CRUD routes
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

4. **Start the backend server:**

   ```bash
   npm run dev
   ```

   Or for production:

   ```bash
   npm start
   ```

5. **Start the React frontend (`client/`):**

   ```bash
   npm --prefix client install
   npm --prefix client run dev
   ```

   The Vite dev server runs on `http://localhost:5173` and proxies `/api` requests to `http://127.0.0.1:5000`.

## API Endpoints

### Auth
| Method | Endpoint | Auth | Status Codes | Description |
| --- | --- | --- | --- | --- |
| `GET` | `/api/health` | Public | `200` | Health check |
| `POST` | `/api/auth/signup` | Public | `201`, `400`, `409` | Register a new customer (`name`, `email`, `password`) and return JWT |
| `POST` | `/api/auth/login` | Public | `200`, `400`, `401` | Authenticate (`email`, `password`) and return JWT |
| `GET` | `/api/auth/me` | Bearer JWT | `200`, `401` | Protected test route returning the authenticated user's details |

### Posts & Moderation
| Method | Endpoint | Auth | Status Codes | Description |
| --- | --- | --- | --- | --- |
| `GET` | `/api/posts` | Public | `200` | List visible (non-hidden) posts with `page` & `limit` pagination |
| `POST` | `/api/posts` | Bearer JWT | `201`, `400`, `401` | Create a post (`title`, `body`, optional `category`) storing `author` |
| `GET` | `/api/posts/:id` | Public | `200`, `400`, `404` | Get a visible post with its replies |
| `PATCH` / `PUT` | `/api/posts/:id` | Author JWT | `200`, `400`, `401`, `403`, `404` | Edit own post (`title`, `body`, `category`) |
| `DELETE` | `/api/posts/:id` | Author JWT | `200`, `400`, `401`, `403`, `404` | Delete own post and its replies |
| `PATCH` | `/api/posts/:id/hide` | Staff JWT | `200`, `400`, `401`, `403`, `404` | Staff-only moderation route to set `isHidden` (defaults to `true`) |

### Replies (Nested Under Posts)
| Method | Endpoint | Auth | Status Codes | Description |
| --- | --- | --- | --- | --- |
| `GET` | `/api/posts/:postId/replies` | Public | `200`, `400`, `404` | List replies for a visible post |
| `POST` | `/api/posts/:postId/replies` | Bearer JWT | `201`, `400`, `401`, `404` | Create a reply (`body`) storing `author` |
| `PATCH` | `/api/posts/:postId/replies/:replyId` | Author JWT | `200`, `400`, `401`, `403`, `404` | Edit own reply |
| `DELETE` | `/api/posts/:postId/replies/:replyId` | Author JWT | `200`, `400`, `401`, `403`, `404` | Delete own reply |
