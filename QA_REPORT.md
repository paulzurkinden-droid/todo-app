# QA_REPORT.md — todo-app

## Overall Verdict: PASS WITH WARNINGS

## Summary

This review covered the full-stack todo-app repository, inspecting the Express/SQLite backend (`backend` branch) and the React/Vite frontend (`frontend` branch) against the architecture spec files on `master`. The codebase is well-structured, follows the layered architecture faithfully, and is clean and readable. However, several medium-to-high severity issues were found: an open CORS policy contradicts the architecture spec, the `status` query parameter on `GET /tasks` is not validated server-side (allowing arbitrary values to be passed to SQLite), the `due_date` date regex accepts calendar-invalid strings (e.g. `9999-99-99`), and the frontend has no error boundary, no loading state, and several missing test scenarios.

## Scores by Category

| Category       | Score | Notes                                                                                     |
|----------------|-------|-------------------------------------------------------------------------------------------|
| Spec Compliance | 9/10 | All 6 endpoints present and correct; minor: CORS spec says restrict to localhost:3000 but code uses open CORS |
| Bug Detection  | 7/10  | Invalid status filter accepted silently; date regex accepts invalid calendar dates; `parseInt` NaN not guarded |
| Security       | 6/10  | CORS is wide open (all origins); status filter query param unvalidated; error messages expose internal detail |
| Error Handling | 8/10  | All endpoints have try/catch and 404 handling; DB migration failure is uncaught at startup; frontend has no error boundary |
| Test Coverage  | 7/10  | All 6 backend endpoints covered; several edge cases missing; frontend tests are solid but App.jsx is untested |
| Performance    | 9/10  | Single DB connection opened once; no N+1 queries; proper indexes in place; fetchTasks is correctly gated by filter changes |
| Code Quality   | 9/10  | Very clean, DRY code; consistent error envelope; no TODO/FIXME comments; minor: magic strings for status values |

---

## Backend Review

### Architecture Compliance
The backend faithfully implements the three-layer architecture (Router → Controller → Repository). All 6 endpoints defined in `API_SPEC.md` are present with correct HTTP methods, paths, request/response shapes, and status codes. The data model in `001_init.sql` exactly matches `DATA_MODEL.md`, including all columns, types, constraints, defaults, and indexes.

### Positive Findings
- **Parameterised queries throughout.** Every SQL statement in `repositories/tasks.js` uses `?` placeholders — no string concatenation.
- **Zod validation** is applied to all mutation endpoints (`POST`, `PUT`, `PATCH`) with structured field-level error messages.
- **Consistent error envelope** `{ error: { code, message } }` across all error responses.
- **WAL mode** enabled on the SQLite connection for better read concurrency.
- **Repository pattern** cleanly isolates SQL; `updated_at` is explicitly set in every `UPDATE`.

### Issues Found

#### 1. CORS is Fully Open (Security — High)
`app.js` calls `app.use(cors())` with no options, allowing any origin. The architecture spec (`DECISIONS.md`, `ARCHITECTURE.md`) explicitly states CORS should be restricted to `http://localhost:3000`. Any website can make credentialed API calls to the server.

**Fix:** `app.use(cors({ origin: 'http://localhost:3000' }));`

#### 2. `GET /tasks?status=` — Unvalidated Query Parameter (Security/Bug — Medium)
The `status` filter in `listTasks` is passed directly to `repo.findAll(status)` without validation. Any string (e.g. `?status=DROP TABLE tasks--`, `?status=unknown`) reaches the SQL `WHERE status = ?` clause. While the parameterised query prevents injection, it silently returns an empty array instead of a `422` error for invalid status values. The API spec implies only `"pending"` and `"done"` are valid.

**Fix:** Validate `status` against `['pending', 'done']` in the controller before passing to the repository; return 422 for invalid values.

#### 3. `due_date` Regex Does Not Validate Calendar Correctness (Bug — Medium)
The regex `/^\d{4}-\d{2}-\d{2}$/` accepts values like `2026-99-99`, `0000-00-00`, or `9999-13-45`. These are syntactically correct but semantically invalid dates. They will be stored in the database and returned to the frontend without error.

**Fix:** After the regex match, parse the string with `new Date(value)` and check `isNaN(date.getTime())`, or use a more precise regex like `/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/`.

#### 4. `parseInt` NaN Not Guarded in Controllers (Bug — Low)
`parseInt(req.params.id, 10)` returns `NaN` if `:id` is not a numeric string (e.g. `/api/tasks/abc`). `NaN` is then passed to repository methods. In SQLite, `WHERE id = NaN` returns no rows, so the controller correctly returns a 404 — but the behaviour is implicit rather than explicit. No explicit guard or `400 Bad Request` is returned for a clearly malformed ID.

**Fix:** Add `if (isNaN(id)) return res.status(400).json({ error: { code: 'INVALID_ID', message: 'id must be an integer' } });`

#### 5. DB Migration Failure Crashes the Process Without a Clear Error (Error Handling — Medium)
`db/index.js` calls `db.exec(migration)` synchronously at module load time. If the migration SQL fails (e.g. corrupt migration file, disk error), the uncaught exception kills the process with a raw stack trace — no user-friendly log or graceful shutdown. `server.js` has no top-level error handler.

**Fix:** Wrap the migration in a `try/catch`; log a human-readable error and call `process.exit(1)` explicitly.

#### 6. `err.message` Exposed in 500 Error Response (Security — Low)
The centralised error handler returns `err.message` verbatim: `message: err.message || 'An unexpected error occurred'`. In production, this could expose internal stack/path details if the error originates from SQLite (e.g. file path, schema names).

**Fix:** In production (`process.env.NODE_ENV === 'production'`), return a generic message; only include `err.message` in development.

---

## Frontend Review

### Architecture Compliance
All required features are implemented: CRUD operations, filter bar (`all`/`pending`/`done`), edit mode with pre-filled form, overdue highlighting (red colour + "⚠ Overdue" text), and delete confirmation via `window.confirm`. State management is correctly centralised in `App.jsx` using `useState`/`useEffect`.

### Positive Findings
- **Consistent API error handling:** All async handlers in `App.jsx` have `try/catch` and set `error` state for display.
- **Date timezone safety:** `TaskItem.jsx` constructs the due date as `new Date(task.due_date + 'T00:00:00')` (local midnight), avoiding UTC off-by-one errors that plague `new Date('YYYY-MM-DD')`.
- **Filter-driven fetch:** `useEffect` depends on `[filter]`, so tasks are re-fetched only when the filter changes — no unnecessary re-renders.
- **Clean component structure:** Components are small, focused, and well-named.
- **No `dangerouslySetInnerHTML`:** No XSS vectors in any component.

### Issues Found

#### 7. No React Error Boundary (Error Handling — High)
There is no `ErrorBoundary` component wrapping the app. If a component throws a synchronous runtime error (e.g. `task.title.toUpperCase()` on a null task), the entire React tree unmounts and the user sees a blank white screen. The `error` state only catches async API errors, not component render errors.

**Fix:** Wrap `<App />` (or the main content) in an `ErrorBoundary` class component that renders a fallback UI.

#### 8. No Loading State (UX — Medium)
`fetchTasks` is async but there is no `isLoading` state. The task list renders empty initially before data arrives, showing the "No tasks yet" empty state briefly on every filter change. On slow networks, this is a poor user experience.

**Fix:** Add `const [isLoading, setIsLoading] = useState(false);` and conditionally render a spinner or skeleton.

#### 9. Potential Stale State After Unmount (Bug — Low)
If `App` unmounts (unlikely in a SPA but possible in testing or future routing) while `fetchTasks` is in-flight, `setTasks(data)` and `setError(...)` will be called on an unmounted component, triggering a React warning. No `AbortController` is used to cancel in-flight requests.

**Fix:** Use `AbortController` and a cleanup function in `useEffect`:
```js
useEffect(() => {
  const controller = new AbortController();
  fetchTasks(filter, controller.signal);
  return () => controller.abort();
}, [filter]);
```

#### 10. TaskForm Does Not Reset on Edit Cancel (Bug — Low)
When a user clicks "Edit" on a task, fills in the form, then clicks "Cancel", the form reverts its display via `setEditingTask(null)` — but the `useEffect` that populates the form only fires when `initialValues` changes. If the user then clicks "Add Task", the form state still holds the edited values until they manually clear it.

**Fix:** In the `useEffect`, add an `else` branch to reset fields when `initialValues` becomes `null`:
```js
useEffect(() => {
  if (initialValues) {
    setTitle(initialValues.title || '');
    setDescription(initialValues.description || '');
    setDueDate(initialValues.due_date || '');
  } else {
    setTitle(''); setDescription(''); setDueDate('');
  }
}, [initialValues]);
```

#### 11. `status` Filter Value Passed Unsanitised to URL (Info)
In `api.js`, `getTasks(status)` builds the URL with `?status=${status}`. If a caller passes a malformed string, it goes directly into the query string. In practice the only callers are the `FilterBar` buttons with hardcoded values, so this is not exploitable — but it is worth a note.

---

## Test Coverage Analysis

### Backend Tests (`server/tests/tasks.test.js`)
- ✅ `GET /tasks` — empty list
- ✅ `POST /tasks` — success (201, all fields)
- ✅ `POST /tasks` — missing title (422)
- ✅ `GET /tasks/:id` — found
- ✅ `GET /tasks/:id` — not found (404)
- ✅ `PUT /tasks/:id` — full update
- ✅ `PATCH /tasks/:id/status` — status toggle
- ✅ `DELETE /tasks/:id` — 204 + verify gone
- ✅ `GET /tasks?status=done` — filter

**Missing backend test scenarios:**
- ❌ `POST /tasks` with invalid `due_date` format (e.g. `"not-a-date"`) → expect 422
- ❌ `POST /tasks` with `title` exceeding 255 characters → expect 422
- ❌ `PUT /tasks/:id` with non-existent id → expect 404
- ❌ `PATCH /tasks/:id/status` with invalid status value → expect 422
- ❌ `DELETE /tasks/:id` with non-existent id → expect 404
- ❌ `GET /tasks?status=invalid` — expect 422 or empty (currently returns empty, no validation)
- ❌ `GET /tasks/:id` with non-numeric id (e.g. `/tasks/abc`) — currently returns 404, should return 400

### Frontend Tests
**TaskForm:**
- ✅ Renders all inputs
- ✅ Validation error on empty title
- ✅ Calls `onSubmit` with correct data
- ✅ Edit mode pre-fills and shows Update button
- ❌ Missing: Cancel button clears form state
- ❌ Missing: Submit does NOT call onSubmit when title is whitespace-only

**TaskItem:**
- ✅ Renders title and description
- ✅ Checkbox state matches status
- ✅ Checkbox click calls onToggle
- ✅ Delete with confirm calls onDelete
- ✅ Overdue indicator shown and styled
- ❌ Missing: Task with status `done` should NOT show overdue indicator even with past due_date
- ❌ Missing: Edit button calls onEdit with the full task object

**TaskList:**
- ✅ Empty state
- ✅ Renders correct number of items
- ❌ Missing: `tasks={null}` or `tasks={undefined}` defensive test

**FilterBar:**
- ✅ All three buttons render
- ✅ Click calls onFilterChange
- ✅ Active button has active style
- ❌ Missing: All and Pending buttons call correct values

**App.jsx:** No integration tests at all.
- ❌ Missing: Full `App` render → create task → appears in list
- ❌ Missing: Delete task → disappears from list
- ❌ Missing: API error → error banner shown

---

## Recommendations

**Priority 1 — Fix immediately (security/data integrity):**
1. **Restrict CORS** to `http://localhost:3000` in `app.js`. Currently wide open.
2. **Validate `status` query parameter** in `listTasks` controller. Invalid values should return 422.
3. **Improve `due_date` regex** to reject calendar-invalid dates like `2026-99-99`.

**Priority 2 — Fix before production (correctness/UX):**
4. **Add React ErrorBoundary** to prevent blank screen on render errors.
5. **Add loading state** to `App.jsx` to prevent flash of empty state.
6. **Fix TaskForm reset on cancel** — form should clear when `initialValues` becomes `null`.
7. **Guard `parseInt` NaN** in controllers — return 400 for non-numeric IDs.

**Priority 3 — Improve (test coverage / robustness):**
8. **Add missing backend tests:** `PUT/:id` not found, `PATCH` invalid status, `DELETE` not found, invalid `due_date` format, invalid status filter.
9. **Add missing frontend tests:** App integration tests, form reset on cancel, edit button behavior.
10. **Wrap DB migration** in try/catch with graceful error logging + `process.exit(1)`.

**Priority 4 — Polish (code quality):**
11. **Extract status enum** `['pending', 'done']` to a shared constants file to avoid magic strings scattered across validation, migration SQL, and mock.
12. **Suppress `err.message` in production** error responses to avoid leaking internals.
13. **Add `AbortController`** cleanup in `App.jsx` `useEffect` to prevent state updates on unmounted components.
