# AMC Sousse Check-In — Backend

NestJS + Prisma + PostgreSQL API for the American Corner Sousse door check-in system.

## 1. Prerequisites

- Node.js 18+
- PostgreSQL 14+ running locally or reachable remotely

## 2. Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env`:
- `DATABASE_URL` — point at your Postgres instance (create the DB first: `createdb amc_checkin`)
- `JWT_SECRET` — set to a long random string
- `ADMIN_PASSKEY` — the passkey staff type into the admin portal (default `admin123`, change it)
- `CORS_ORIGINS` — comma-separated origins allowed to call the API (add wherever you host `visitor.html` / `admin.html`)

## 3. Database

```bash
npx prisma migrate dev --name init   # creates tables
npx prisma db seed                   # loads demo sessions/participants
```

## 4. Run

```bash
npm run start:dev     # http://localhost:3001/api
```

## 5. API overview

| Method | Route                    | Auth   | Purpose                                   |
|--------|---------------------------|--------|--------------------------------------------|
| POST   | /api/auth/login            | public | Staff passkey login → JWT                  |
| GET    | /api/activities             | public | List sessions (visitor kiosk)              |
| POST   | /api/activities             | admin  | Create session                             |
| DELETE | /api/activities/:id         | admin  | Delete session                             |
| POST   | /api/checkins                | public | Visitor check-in (phone + activityId)      |
| GET    | /api/checkins                | admin  | Raw check-in logs                          |
| GET    | /api/checkins/stats           | admin  | Aggregated data for the analytics charts   |
| DELETE | /api/checkins                | admin  | Wipe all logs                              |
| GET    | /api/participants             | admin  | Full roster                                |
| GET    | /api/participants/search?phone= | admin | Look up one participant + their history |
| POST   | /api/participants             | admin  | Enroll a participant in a session          |
| DELETE | /api/participants/:id         | admin  | Remove an enrollment                       |

Admin routes require `Authorization: Bearer <token>` from `/api/auth/login`.

## 6. Connecting the frontend

Open `visitor.html` / `admin.html` and set the `API_BASE` constant near the top of the `<script>` block to wherever this API is reachable (e.g. `http://localhost:3001/api` for local dev, or your deployed URL).

## 7. Deploying

- Any Node host works (Railway, Render, a VPS, etc.) — just set the same env vars and run `npm run build && npm run start:prod`.
- Run `npx prisma migrate deploy` against the production database before first boot.
- Point `CORS_ORIGINS` at the real domain(s) serving the frontend files.
- Put the API behind HTTPS in production; the admin JWT is a bearer token and should not travel over plain HTTP.
