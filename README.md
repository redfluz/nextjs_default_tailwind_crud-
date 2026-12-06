# Next.js Admin (JavaScript)

This version keeps the NextGo admin frontend and runs the backend in JavaScript using Next.js Node route handlers, MySQL, and signed HTTP-only sessions.

## Backend locations

- `app/api/[...path]/route.js` exposes the HTTP API.
- `app/api/[...path]/route.js` is the Next.js route adapter.
- `app/lib/server/api.js` dispatches requests to controllers.
- `app/lib/server/controllers/` translates HTTP requests and responses.
- `app/lib/server/services/` contains application rules and workflows.
- `app/lib/server/repositories/` contains MySQL queries and transactions.
- `app/lib/server/db.js`, `session.js`, and `http.js` provide shared infrastructure.
- `app/lib/server/db.js` creates the shared MySQL connection pool.
- `app/lib/server/session.js` signs and validates the session cookie.
- `server/realtime.js` serves message and notification WebSockets on port 8081.
- `scripts/` contains the schema migration and demo seed commands.

## Setup

1. Install Node.js 20.9 or later and MySQL 8.
2. Copy `.env.example` to `.env`, set the database credentials, and choose a long random `APP_KEY`.
3. Create the database named in `DB_NAME`.
4. Install dependencies and initialize the schema:

```sh
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Use `npm run dev` for local development. It starts Next.js in development mode with hot reload and also starts the realtime server.

To run the production version locally, build it first, then start it:

```sh
npm run build
npm start
```

`npm start` runs the production Next.js server and the realtime server; it does not build the app for you.

The demo accounts are `admin@example.com`, `manager@example.com`, and `viewer@example.com`; each starts with password `password`.

Both commands launch the realtime server, which is required for live message delivery, unread badges, and notifications. The frontend connects to port 8081 by default, so `NEXT_PUBLIC_REALTIME_URL` is only needed when that server is hosted at a different URL. Use `npm run realtime` only when you want to run the WebSocket server separately. Use the same `APP_KEY` in both processes.

The API supports authentication, users, roles, pages, permissions, activity, profiles, and direct messages. Schema changes live in numbered files in `migrations/`. Uploaded messages are stored privately in `storage/messages/` by default.
