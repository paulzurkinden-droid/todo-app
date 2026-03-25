# DATA_MODEL.md — todo-app

## Overview

The database is a single SQLite file (`todo.db`). There is one table: `tasks`. No foreign keys or joins are required in v1 — all task data is self-contained in a single row.

---

## Entity: Task

A task represents a single item on the user's to-do list.

| Column       | Type      | Constraints                                  | Description                                 |
|-------------|-----------|----------------------------------------------|---------------------------------------------|
| `id`         | `INTEGER` | `PRIMARY KEY AUTOINCREMENT`                  | Surrogate key, auto-assigned on insert      |
| `title`      | `TEXT`    | `NOT NULL`, max 255 chars (enforced in app)  | Short label for the task                    |
| `description`| `TEXT`    | `NOT NULL DEFAULT ''`                        | Optional longer notes                       |
| `status`     | `TEXT`    | `NOT NULL DEFAULT 'pending'`, CHECK constraint | `'pending'` or `'done'`                    |
| `due_date`   | `TEXT`    | Nullable                                     | ISO 8601 date string `YYYY-MM-DD`; null = no due date |
| `created_at` | `TEXT`    | `NOT NULL DEFAULT (datetime('now'))`         | UTC timestamp, set once on insert           |
| `updated_at` | `TEXT`    | `NOT NULL DEFAULT (datetime('now'))`         | UTC timestamp, updated on every mutation    |

---

## Migration SQL

`server/migrations/001_init.sql`

```sql
CREATE TABLE IF NOT EXISTS tasks (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT    NOT NULL,
  description TEXT    NOT NULL DEFAULT '',
  status      TEXT    NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'done')),
  due_date    TEXT,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Index for filtering by status (common query pattern)
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks (status);

-- Index for sorting/filtering by due_date
CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks (due_date);
```

---

## `updated_at` Maintenance

SQLite does not auto-update `updated_at` on row mutation. The repository layer explicitly sets `updated_at = datetime('now')` in every `UPDATE` statement.

Example:

```sql
UPDATE tasks
SET    title       = ?,
       description = ?,
       status      = ?,
       due_date    = ?,
       updated_at  = datetime('now')
WHERE  id = ?;
```

---

## Notes & Constraints

- **No soft deletes in v1.** `DELETE` is permanent. Recycle bin / undo can be added in v2 with a `deleted_at` nullable column.
- **Timestamps stored as TEXT.** SQLite has no native `DATETIME` type; ISO 8601 strings sort lexicographically, which is equivalent to chronological order.
- **`due_date` is nullable.** A `NULL` value means "no due date" — the frontend displays nothing in that case.
- **Single-table design.** Adding tags, categories, or subtasks in a future version would introduce new tables and foreign keys; the current schema is intentionally minimal.

---

## Entity Relationship Diagram (v1)

```
┌──────────────────────────────┐
│            tasks             │
├──────────────────────────────┤
│ id          INTEGER  PK AI   │
│ title       TEXT     NOT NULL│
│ description TEXT             │
│ status      TEXT     NOT NULL│
│ due_date    TEXT     NULLABLE│
│ created_at  TEXT     NOT NULL│
│ updated_at  TEXT     NOT NULL│
└──────────────────────────────┘
```

_(Single entity; no relationships in v1.)_
