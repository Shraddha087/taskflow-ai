# TaskFlow AI

A full-stack task and productivity manager with AI assistance. Users register, manage tasks with priority, status, deadlines and categories, track progress on a statistics panel, and use AI to write task descriptions or split a large task into actionable steps.

- **Live demo:** _add your deployed URL here_
- **Screenshots / recording:** see `docs/screenshots/` _(add yours)_
- **SyncSaS Technologies on GitHub:** _<paste the SyncSaS Technologies GitHub organization link here>_

## Features

- Registration, login, JWT-protected sessions, sign out, automatic sign-out on expired tokens
- Create, view, update, delete tasks; quick status change and one-click "done"
- Priority (low / medium / high), status (to do / in progress / done), deadline, free-text category
- Steps (subtasks) per task with progress (`2/5 steps`)
- Search (title and description), filters (status, priority, category), sorting (date, deadline, priority, title)
- Statistics: total, per status, overdue, completion ring, priority breakdown
- AI assistant: **Write description** and **Break into steps** with suggestions the user can accept, edit or dismiss
- Loading, empty and error states everywhere; responsive layout; keyboard-accessible; light and dark themes

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router 6, Vite, plain CSS |
| Backend | Node.js 18+, Express 4, Mongoose 8 |
| Database | MongoDB |
| Auth & security | JWT, bcryptjs (12 rounds), helmet, CORS allow-list, express-rate-limit |
| Validation | Zod |
| AI | Anthropic Messages API (Claude), with a documented mock fallback |

## Getting started

**Prerequisites:** Node.js 18+, and MongoDB running locally or an Atlas connection string.

```bash
git clone <your-repo-url> && cd taskflow-ai

# 1. API
cd server
cp .env.example .env        # then edit values (see below)
npm install
npm run dev                 # http://localhost:5000

# 2. Client (new terminal)
cd client
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173 (proxies /api to :5000)
```

Production build of the client: `npm run build` in `client/` (output in `client/dist`).

### Environment variables

`server/.env`

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | Long random string used to sign tokens |
| `JWT_EXPIRES_IN` | no | Token lifetime, default `7d` |
| `PORT` | no | Default `5000` |
| `CLIENT_URL` | no | Allowed CORS origin(s), comma-separated. Default `http://localhost:5173` |
| `ANTHROPIC_API_KEY` | no | Enables real AI. **If empty, the mock AI service is used** |
| `AI_MODEL` | no | Default `claude-haiku-5-5` |

`client/.env`: `VITE_API_URL` (empty in development; set to the deployed API URL, e.g. `https://api.example.com/api`, in production).

No secrets are committed: `.env` is git-ignored and only `.env.example` files are tracked.

## AI feature and mock service

`server/src/services/aiService.js` exposes two functions:

- `describeTask({ title, category })` returns a 2–3 sentence description.
- `breakDownTask({ title, description })` returns 3–8 imperative steps.

With `ANTHROPIC_API_KEY` set, it calls the Anthropic Messages API (20 s timeout, JSON output parsed and validated, steps capped and trimmed). Without a key it returns deterministic template output and the UI labels it **"Sample output (no AI key configured)"**, so reviewers can run the whole app without an account. API failures map to clear errors (`502` unavailable, `504` timeout, rate-limit message), shown inline in the form; the AI endpoints are additionally rate-limited to 20 requests/minute/IP.

## Architecture

```
client (React SPA)  ──HTTP/JSON, Bearer JWT──▶  server (Express)  ──Mongoose──▶  MongoDB
                                                    └──▶ AI service ──▶ Anthropic API (or mock)
```

```
server/src
  app.js, server.js     app wiring / bootstrap (env check, DB connect)
  routes/               URL → middleware → controller mapping
  controllers/          request handling, no HTTP framework details leaking into models
  middleware/           auth (JWT), validate (Zod), error (central handler)
  models/               User, Task (Mongoose schemas)
  services/aiService.js external AI + mock behind one interface
  validators/           Zod schemas for every input
client/src
  api/client.js         single fetch wrapper: base URL, token, error normalisation
  context/              AuthContext (session state)
  hooks/                useTasks (filters, list, stats), useDebounce
  pages/                AuthPage (login+register), Dashboard
  components/           StatsPanel, FilterBar, TaskItem, TaskForm (+AI assist), StateMessage
```

### Technical decisions

- **Layered backend** (routes → controllers → models, services for integrations) keeps each file small and testable.
- **Ownership by construction:** every task query includes `user: req.user._id`, and `user` is never read from request bodies, so one user can never read or modify another's data. Missing and foreign tasks both return `404`.
- **Zod validation at the edge** parses, trims and types input and returns field-level errors (`details`) that the forms display next to the right field.
- **One error contract:** all failures are `{ message, details? }`; Mongoose validation, cast, duplicate-key and JSON-parse errors are mapped centrally; 5xx messages are hidden in production.
- **Server-side filtering/sorting/pagination** using indexed queries (`user + status + deadline`). Priority is sorted through a denormalised numeric `priorityRank` kept in sync by a save hook. Search input is regex-escaped to prevent ReDoS/regex injection.
- **Statistics via one `$facet` aggregation** instead of several round trips.
- **Subtasks embedded** in the task document: they are always read and written with their parent, never queried alone, and are capped at 20.
- **Passwords** are hashed with bcrypt and excluded from queries (`select: false`); login returns the same error for unknown email and wrong password.
- **JWT in `localStorage`** keeps the SPA simple and deployable across origins. Trade-off: exposed to XSS; React escapes output and no raw HTML is rendered. An httpOnly-cookie flow would be the next hardening step.
- **State management:** React context for auth and a custom hook for tasks; no extra state library was needed for this size. A request-id guard discards out-of-order responses while filtering.
- **Known limitations / next steps:** no refresh tokens, no automated tests yet, deadline sort places tasks without a deadline first in ascending order, pagination is supported by the API but the UI loads the first 50 tasks.

## Documentation

- API reference: [`docs/API.md`](docs/API.md)
- Database schema: [`docs/SCHEMA.md`](docs/SCHEMA.md)

## AI tools and external APIs used

- **Anthropic API (Claude)** at runtime for the task assistant (optional; mock fallback).
- **Claude (Anthropic chat assistant)** was used during development as a coding aid. _Edit this list to match exactly what you used._
- Fonts: Public Sans via Google Fonts.

## Originality statement

_I confirm that this project was implemented by me, that I understand the code I am submitting, and that AI tools were used only as disclosed above._

Name: _your name_  Date: _date_
