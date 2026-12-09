# Next.js Admin (JavaScript)

This version keeps the NextGo admin frontend and runs the backend in JavaScript using Next.js Node route handlers, MySQL, and signed HTTP-only sessions.

## Requirements

- Node.js 20.9 or later
- MySQL 8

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

`npm run dev` starts Next.js in development mode with hot reload and also starts the realtime server.

To run the production version locally, build it first, then start it:

```sh
npm run build
npm start
```

`npm start` runs the production Next.js server and the realtime server; it does not build the app for you.

The demo accounts are `admin@example.com`, `manager@example.com`, and `viewer@example.com`; each starts with password `password`.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Next.js development server plus the realtime server |
| `npm run build` | Production build |
| `npm start` | Production Next.js server plus the realtime server |
| `npm run lint` | ESLint |
| `npm run db:migrate` | Apply the SQL files in `migrations/` in order |
| `npm run db:seed` | Insert the demo users, roles, pages, and messages |
| `npm run realtime` | Run only the WebSocket server (port 8081 by default) |

## Project structure

- `app/` contains the Next.js routes and UI.
- `app/api/[...path]/route.js` is the Next.js route adapter that exposes the HTTP API.
- `app/lib/server/api.js` dispatches requests to controllers.
- `app/lib/server/controllers/` translates HTTP requests and responses.
- `app/lib/server/services/` contains application rules and workflows.
- `app/lib/server/repositories/` contains MySQL queries and transactions.
- `app/lib/server/db.js` creates the shared MySQL connection pool.
- `app/lib/server/session.js` signs and validates the session cookie.
- `app/lib/server/http.js` and `app/lib/server/errors.js` provide shared request and error helpers.
- `server/realtime.js` serves message and notification WebSockets on port 8081.
- `scripts/` contains the schema migration, demo seed, and dev/prod start commands.
- `migrations/` contains numbered SQL schema changes, applied in order.
- `storage/messages/` holds uploaded message attachments by default.

## Environment variables

See `.env.example` for the full list.

- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, `DB_NAME` configure the MySQL connection.
- `APP_KEY` signs session cookies and must be shared by the Next.js app and the realtime server.
- `MESSAGE_UPLOAD_DIR` overrides where message attachments are stored (defaults to `storage/messages`).
- `REALTIME_PORT` sets the realtime server port (defaults to `8081`).
- `NEXT_PUBLIC_REALTIME_URL` is only needed when the realtime server is hosted at a different URL than the frontend's default.
- `REALTIME_ALLOWED_ORIGINS` optionally restricts which browser origins may open the realtime socket.

## Realtime

Both `npm run dev` and `npm start` launch the realtime server, which is required for live message delivery, unread badges, and notifications. Use `npm run realtime` only when you want to run the WebSocket server separately. Use the same `APP_KEY` in both processes.

## API

The API supports authentication, users, roles, pages, permissions, activity, profiles, and direct messages. Schema changes live in numbered files in `migrations/`. Uploaded messages are stored privately in `storage/messages/` by default.
