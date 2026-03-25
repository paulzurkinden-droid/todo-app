# ARCHITECTURE.md — todo-app

## Overview

`todo-app` is a full-stack task management application. It follows a classic three-tier architecture: a React SPA on the frontend, a Node.js/Express REST API on the backend, and SQLite as a lightweight embedded database.

---

## System Components

```
┌─────────────────────────────────────────────────────────┐
│                        Browser                          │
│                                                         │
│   ┌─────────────────────────────────────────────────┐   │
│   │              React SPA (port 3000)              │   │
│   │                                                 │   │
│   │  ┌──────────┐  ┌──────────┐  ┌──────────────┐  │   │
│   │  │ TaskList │  │ TaskForm │  │ TaskItem     │  │   │
│   │  └──────────┘  └──────────┘  └──────────────┘  │   │
│   │          └─────────┬──────────┘                 │   │
│   │              API Service Layer                  │   │
│   └─────────────────────┬───────────────────────────┘   │
└─────────────────────────┼───────────────────────────────┘
                          │ HTTP/REST (JSON)
┌─────────────────────────▼───────────────────────────────┐
│              Node.js / Express API (port 4000)          │
│                                                         │
│  ┌─────────────┐   ┌──────────────┐   ┌─────────────┐  │
│  │   Router    │──▶│  Controller  │──▶│  Repository │  │
│  │ /api/tasks  │   │  (business   │   │  (data acc.)│  │
│  └─────────────┘   │   logic)     │   └──────┬──────┘  │
│                    └──────────────┘          │          │
└──────────────────────────────────────────────┼──────────┘
                                               │ better-sqlite3
┌──────────────────────────────────────────────▼──────────┐
│                   SQLite (todo.db)                      │
│                                                         │
│                    tasks table                          │
└─────────────────────────────────────────────────────────┘
```

---

## Frontend (React SPA)

| Concern        | Detail                                      |
|---------------|---------------------------------------------|
| Framework      | React 18 (Vite)                             |
| State          | React `useState` / `useEffect` (no Redux)  |
| HTTP client    | `fetch` (native browser API)               |
| Routing        | React Router v6 (single route `/`)         |
| Styling        | CSS Modules                                 |

### Key Components

- **`App`** — root; holds global task state
- **`TaskForm`** — controlled form for creating/editing tasks
- **`TaskList`** — renders the filtered/sorted list of tasks
- **`TaskItem`** — single row; inline status toggle + delete button
- **`apiService.js`** — thin wrapper around `fetch`, centralises base URL and error handling

---

## Backend (Node.js / Express)

| Concern        | Detail                                       |
|---------------|----------------------------------------------|
| Runtime        | Node.js ≥ 20 LTS                            |
| Framework      | Express 4                                    |
| DB driver      | `better-sqlite3` (synchronous, no callback hell) |
| Validation     | `zod` (schema validation on every endpoint) |
| Error handling | Centralised Express error middleware         |
| CORS           | `cors` middleware, allow `http://localhost:3000` |

### Layer Responsibilities

| Layer      | File(s)                        | Responsibility                          |
|-----------|--------------------------------|-----------------------------------------|
| Router     | `src/routes/tasks.js`          | Map HTTP verbs + paths to controllers   |
| Controller | `src/controllers/tasks.js`     | Parse request, call repository, respond |
| Repository | `src/repositories/tasks.js`    | All SQL queries, no business logic      |
| DB init    | `src/db/index.js`              | Open connection, run migrations         |

---

## Database (SQLite)

Single file `todo.db` at the project root. Schema applied via a `migrations/001_init.sql` script on startup.

---

## Development Setup

```
todo-app/
├── client/          # React app (Vite)
│   ├── src/
│   └── package.json
├── server/          # Express API
│   ├── src/
│   ├── migrations/
│   └── package.json
├── todo.db          # SQLite file (gitignored)
└── README.md
```

Both `client` and `server` are independent npm workspaces. A root `package.json` provides `npm run dev` to start both concurrently.

---

## Error Handling Pattern

All API errors return a consistent JSON envelope:

```json
{
  "error": {
    "code": "TASK_NOT_FOUND",
    "message": "Task with id 42 does not exist"
  }
}
```

HTTP status codes follow standard semantics (200, 201, 400, 404, 422, 500).

---

## Security Considerations

- Input validation with `zod` on every mutation endpoint
- SQL queries use parameterised statements (no string concatenation)
- CORS restricted to the frontend origin
- No authentication in v1 (single-user, local deployment)
