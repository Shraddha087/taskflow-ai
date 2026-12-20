# Database schema (MongoDB / Mongoose)

## users

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | |
| `name` | String | required, 2–60 |
| `email` | String | required, **unique**, lowercase |
| `password` | String | bcrypt hash, `select: false` |
| `createdAt`, `updatedAt` | Date | timestamps |

## tasks

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | |
| `user` | ObjectId → `users` | required, indexed; owner |
| `title` | String | required, ≤ 120 |
| `description` | String | ≤ 2000 |
| `status` | enum | `todo` (default), `in-progress`, `done` |
| `priority` | enum | `low`, `medium` (default), `high` |
| `priorityRank` | Number | 1/2/3, derived from `priority` for sorting; hidden from API |
| `category` | String | ≤ 40, default `General` |
| `deadline` | Date \| null | |
| `completedAt` | Date \| null | set when status becomes `done` |
| `subtasks` | `[{ _id, title, done }]` | embedded, max 20 (validator) |
| `createdAt`, `updatedAt` | Date | timestamps |

## Relationships and indexes

```
users 1 ───── * tasks (tasks.user → users._id)
tasks 1 ───── * subtasks (embedded)
```

- `tasks.user` (single) and `{ user: 1, status: 1, deadline: 1 }` (compound) support the list, filter and stats queries.
- `users.email` unique index.
