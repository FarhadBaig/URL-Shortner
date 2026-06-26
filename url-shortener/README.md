# Waypoint — URL Shortener

A full-stack URL shortener: React frontend, Express/PostgreSQL backend, click
analytics dashboard, no login required (links are remembered per-browser via
localStorage).

## Architecture

```
url-shortener/
├── docker-compose.yml      # Postgres + Temporal server + Temporal Web UI
├── backend/                # Express API
│   └── src/
│       ├── app.js          # Middleware + route wiring
│       ├── server.js       # API entry point
│       ├── config/db.js    # pg connection pool
│       ├── db/init.sql     # Schema, auto-run by Postgres on first boot
│       ├── controllers/    # Business logic
│       ├── routes/         # /api/* route definitions
│       ├── middleware/     # Rate limiting + centralized error handling
│       ├── temporal/       # Durable click-tracking workflow + worker
│       │   ├── activities.js  # The actual DB write Temporal retries on failure
│       │   ├── workflows.js   # Orchestration + retry policy
│       │   ├── worker.js      # Worker process entry point (run separately)
│       │   └── client.js      # Client used by the API to start workflows
│       └── utils/          # Short code generation, URL validation
└── frontend/                # React (Vite) app
    └── src/
        ├── App.jsx
        ├── api.js          # fetch wrapper for the backend
        ├── hooks/          # localStorage-backed "my links" tracking
        └── components/
```

## Reliability choices baked in

- **Input validation** — rejects malformed URLs and blocks `localhost` /
  private IP ranges as redirect targets (basic SSRF protection).
- **Rate limiting** — `/api/shorten` is capped per IP to deter abuse.
- **Parameterized SQL everywhere** — no string-built queries, no injection risk.
- **Centralized error handling** — consistent JSON error shape, stack traces
  never sent to the client, 5xx errors logged server-side.
- **Connection pool error handling** — a dropped idle Postgres connection
  won't crash the process.
- **Graceful shutdown** — `SIGINT`/`SIGTERM` close the HTTP server and DB pool
  cleanly.
- **Dedup on shorten** — re-shortening the same URL returns the existing code
  instead of creating duplicate rows.
- **Collision retry** — on the astronomically rare chance two generated codes
  collide, the insert retries instead of failing the request.
- **Durable click tracking (Temporal)** — every redirect starts a Temporal
  workflow that records the click and increments the counter atomically. If
  the database is briefly unavailable, or the worker process crashes mid-write,
  Temporal automatically retries the workflow (with backoff) until it
  succeeds — clicks are never silently dropped the way a fire-and-forget
  write would. If Temporal's own server is unreachable, the API falls back to
  a direct write so a Temporal outage alone doesn't take tracking down.

## Running it locally

**1. Start Postgres + Temporal**

```bash
docker compose up -d
```

This starts Postgres on `localhost:5432` (auto-creating the app's tables from
`init.sql`) plus the Temporal server (`localhost:7233`) and its Web UI
(`http://localhost:8233`), reusing the same Postgres engine for Temporal's own
storage.

Check `docker compose ps` — you want `postgres` and `temporal` both up
(`postgres` should say `healthy`).

**2. Start the backend API**

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

API runs on `http://localhost:4000`. Check `http://localhost:4000/health`.

> **Note:** the Temporal SDK requires **Node 20+**. Run `node --version` to
> check; if you're on an older Node, update it before `npm install`.

**3. Start the Temporal worker — a separate process**

In a **new terminal**, same `backend` folder:

```bash
cd backend
npm run worker
```

This is what actually executes the click-recording workflow. Leave it
running. Without it, clicks will queue up in Temporal but never get
processed until you start it.

**4. Start the frontend**

In **another new terminal**:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

App runs on `http://localhost:5173`.

You should now have **4 things running**: Postgres + Temporal (Docker), the
API, the worker, and the frontend.

## How it works

1. Paste a URL into the form → `POST /api/shorten` validates it, generates a
   7-character code, stores the mapping, returns a short URL.
2. Visiting `http://localhost:4000/<code>` looks up the code, **starts a
   Temporal workflow** to record the click, and immediately issues a 302
   redirect — it doesn't wait for the workflow to finish, just for Temporal to
   durably accept it.
3. The Temporal **worker** (the separate process from step 3 above) picks up
   that workflow and runs the actual database write, retrying automatically
   if it fails.
4. The frontend remembers which codes *this browser* created (localStorage)
   and calls `GET /api/stats/:code` to rebuild the list and power the
   analytics panel (total clicks + a 14-day clicks-per-day chart).

**To see it in action:** open the Temporal Web UI at `http://localhost:8233`
after clicking a short link — you'll see the `recordClickWorkflow` execution
appear and complete. Try stopping the worker (`Ctrl+C`) and clicking a link a
few times: the workflows will sit there as "Running" in the UI, queued, then
all complete the moment you restart the worker — nothing gets lost.

## API reference

| Method | Route               | Description                          |
|--------|---------------------|---------------------------------------|
| POST   | `/api/shorten`      | Body: `{ "url": "..." }` → creates/returns a short link |
| GET    | `/api/stats/:code`  | Returns link details + 14-day click history |
| GET    | `/:code`             | Public redirect to the original URL  |
| GET    | `/health`            | Health check                          |

## Next steps if you want to extend this

- Custom aliases (let the user pick their own code)
- Link expiration
- Containerize the backend too (add a `Dockerfile` + service in `docker-compose.yml`)
- Swap localStorage tracking for real accounts if you need links to follow a
  user across devices
