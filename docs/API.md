# API reference

Base URL: `/api`. JSON in, JSON out. Protected routes need `Authorization: Bearer <token>`.

Errors always look like `{ "message": "...", "details": { "field": "reason" } }` (`details` only for validation errors).

| Status | Meaning |
|---|---|
| 400 | Validation failed / malformed id or JSON |
| 401 | Missing, invalid or expired token; wrong credentials |
| 404 | Route or resource not found (also for another user's task) |
| 409 | Email already registered |
| 429 | Rate limit exceeded |
| 502 / 504 | AI service failed / timed out |

## Auth

| Method | Path | Body | Response |
|---|---|---|---|
| POST | `/auth/register` | `{ name, email, password }` (password ≥ 8 chars, letter + number) | `201 { token, user }` |
| POST | `/auth/login` | `{ email, password }` | `200 { token, user }` |
| GET | `/auth/me` 🔒 | none | `200 { user }` |

## Tasks 🔒 (all scoped to the signed-in user)

| Method | Path | Description |
|---|---|---|
| GET | `/tasks` | List tasks. Query: `search`, `status`, `priority`, `category`, `overdue=true`, `sortBy` (`createdAt`\|`deadline`\|`priority`\|`title`), `order` (`asc`\|`desc`), `page`, `limit` (≤100). Returns `{ tasks, total, page, pages }` |
| GET | `/tasks/stats` | `{ total, byStatus, byPriority, overdue, completionRate, categories[] }` |
| POST | `/tasks` | Create. Body below. `201 { task }` |
| GET | `/tasks/:id` | `{ task }` |
| PATCH | `/tasks/:id` | Partial update, same fields as create. `{ task }` |
| DELETE | `/tasks/:id` | `204` |

Task body:

```json
{
  "title": "Prepare Q3 report",          // required, 1-120
  "description": "…",                     // ≤ 2000
  "status": "todo | in-progress | done",
  "priority": "low | medium | high",
  "category": "Work",                     // ≤ 40, default "General"
  "deadline": "2026-12-31" ,              // or null
  "subtasks": [{ "title": "Gather data", "done": false }]   // ≤ 20
}
```

## AI 🔒 (20 requests/minute)

| Method | Path | Body | Response |
|---|---|---|---|
| POST | `/ai/describe` | `{ title, category? }` | `{ description, source }` |
| POST | `/ai/breakdown` | `{ title, description? }` | `{ steps: string[], source }` |

`source` is `"claude"` or `"mock"`.

## Health

`GET /health` → `{ "status": "ok" }`
