# American Corner Sousse — Check-In System

ID-only check-in kiosk + admin portal, backed by a NestJS + Prisma + PostgreSQL API.

## Run everything with Docker

This is the easiest way to run the whole stack (database + API + frontend) with one command, no local Postgres or Node setup required.

### 1. Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running (Windows/Mac) or Docker Engine + Compose (Linux)

### 2. Configure

```bash
cp .env.example .env
```

Edit `.env` and set real values for `POSTGRES_PASSWORD`, `JWT_SECRET`, and `ADMIN_PASSKEY`. Leave `CORS_ORIGINS=*` for local testing.

### 3. Start everything

```bash
docker compose up --build
```

This will:
- Start a PostgreSQL container with a persistent volume (your data survives restarts)
- Build and start the backend API on **http://localhost:3001/api** (migrations run automatically on startup)
- Build and start the frontend on **http://localhost:8080** — visitor kiosk at `/`, admin portal at `/admin`

First run takes a minute or two while images build. Subsequent `docker compose up` runs are fast.

### 4. Seed demo data (optional)

The containers start with an empty database — no auto-seed, since this is meant to also work as your production setup. To load demo sessions/participants for testing:

```bash
docker compose exec backend npx prisma db seed
```

Or just add real sessions and participants through the admin portal at `http://localhost:8080/admin`.

### 5. Stop everything

```bash
docker compose down          # stop containers, keep the database volume
docker compose down -v       # stop containers AND wipe the database
```

## Deploying to a real server

Any host that runs Docker works: a VPS (DigitalOcean, Hetzner, OVH — good options if you want something in/near Tunisia), or a platform like Railway/Render that supports deploying from a `Dockerfile`.

1. Copy this whole project to the server, or push it to a GitHub repo and pull it there.
2. Set real values in `.env` (`POSTGRES_PASSWORD`, `JWT_SECRET`, `ADMIN_PASSKEY`).
3. Set `CORS_ORIGINS` to your real domain, e.g. `https://checkin.americancornersousse.org`.
4. The frontend finds the backend automatically: `API_BASE` (top of the `<script>` tag in `visitor.html`/`admin.html`) is built from the address the page was opened on, using port 3001 on the same host. Only edit it if your backend lives on a different domain or port (e.g. `https://api.americancornersousse.org/api`), then rebuild: `docker compose build frontend`.
5. Put both services behind HTTPS — either via a reverse proxy (Caddy or nginx with Let's Encrypt) or your hosting platform's built-in TLS.
6. `docker compose up -d --build` to run in the background.

## Face check-in with CompreFace (optional)

Visitors can check in with **ID** or with **face** — both appear as equal options once face check-in is enabled. Face recognition is done by [CompreFace](https://github.com/exadel-inc/CompreFace), which runs **separately** from this project (for example on a laptop). This project only needs its URL and an API key; if they are left empty, the face option simply doesn't appear.

### 1. Install and set up CompreFace
1. Install CompreFace by following its own docs (it runs as a Docker stack; its web UI is normally at `http://localhost:8000`). Give it roughly 4 GB of free RAM.
2. In the CompreFace UI, create an **Application**, add a **Face Recognition** service to it, and copy that service's **API key**.

### 2. Connect it to this project
Add to your `.env` (see `.env.example`):

```
# CompreFace on the same machine as Docker:
COMPREFACE_URL=http://host.docker.internal:8000
# ...or on another computer, use its LAN IP instead:
# COMPREFACE_URL=http://192.168.0.50:8000
COMPREFACE_API_KEY=your-api-key-here
FACE_MATCH_THRESHOLD=0.9
```

Then restart: `docker compose up -d --build`. The machine running CompreFace must be on and its firewall must allow port 8000.

### 3. Enroll faces (staff)
In the admin portal, open the **Class Enrollment** table and click **Enroll** next to a participant. You will be asked to confirm the person has **consented** to storing their face, then choose/take a photo. Use **+** to add more photos (2–3 per person improves accuracy) and **🗑** to delete a person's face data. Removing a participant's last enrollment also deletes their face data. Face images are stored only in CompreFace; this app stores just a "has a face enrolled" flag.

### 4. Visitors
After choosing a session, visitors pick **Check in with ID** or **Check in with face**. The face option opens the device camera app; the photo is sent to the backend and matched automatically. If a face isn't recognized, the visitor can retry or pick the other method. The admin logs show which method each check-in used.

> **Camera note:** the face option uses the device's camera app (a file input with `capture`), which works over plain `http://` on the local network — no HTTPS certificate needed.

## Running without Docker

See `backend/README.md` for the manual Node + local PostgreSQL setup.
