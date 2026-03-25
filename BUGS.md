# BUGS.md — todo-app

> Reviewed branches: `backend`, `frontend`  
> Spec source: `master` (ARCHITECTURE.md, API_SPEC.md, DATA_MODEL.md, DECISIONS.md)  
> Total bugs: 13 (1 High, 5 Medium, 5 Low, 2 Info)

---

### BUG-001 — CORS Policy Is Fully Open (Contradicts Spec)

- **Severity:** High
- **Location:** `server/src/app.js:9`
- **Branch:** backend
- **Description:** `app.use(cors())` is called with no options, which allows requests from any origin (`Access-Control-Allow-Origin: *`). The architecture specification in `DECISIONS.md` and `ARCHITECTURE.md` explicitly states: *"CORS restricted to `http://localhost:3000`"*.
- **Impact:** Any website (including malicious ones) can make API requests to the Express server from a user's browser. This is especially dangerous if authentication is added in the future without revisiting the CORS policy. Even without auth, it allows data exfiltration from the local todo database.
- **Fix:**
  ```js
  app.use(cors({ origin: 'http://localhost:3000' }));
  ```

---

### BUG-002 — `GET /tasks?status=` Query Parameter Not Validated

- **Severity:** Medium
- **Location:** `server/src/controllers/tasks.js:27-31`
- **Branch:** backend
- **Description:** The `status` query parameter is extracted from `req.query` and passed directly to `repo.findAll(status)` without any validation. Values like `?status=invalid`, `?status=anything`, or multi-value arrays are accepted silently. The parameterised SQL `WHERE status = ?` is safe from injection, but the API returns an empty array `[]` with status `200` for invalid values instead of a `422` error.
- **Impact:** Clients receive misleading success responses for invalid requests. An API contract violation — the spec implies only `"pending"` and `"done"` are valid. If the status enum ever expands, silent acceptance of old/invalid values could cause subtle data bugs.
- **Fix:**
  ```js
  if (status && !['pending', 'done'].includes(status)) {
    return res.status(422).json({
      error: { code: 'VALIDATION_ERROR', message: 'status must be pending or done' }
    });
  }
  ```

---

### BUG-003 — `due_date` Regex Accepts Calendar-Invalid Dates

- **Severity:** Medium
- **Location:** `server/src/validation/tasks.js:5`
- **Branch:** backend
- **Description:** The regex `/^\d{4}-\d{2}-\d{2}$/` validates format only, not calendar correctness. Strings like `"2026-99-99"`, `"0000-00-00"`, `"2026-13-45"`, or `"9999-02-31"` all pass validation and are stored in the database.
- **Impact:** Invalid date strings are persisted and returned by the API. The frontend's overdue calculation `new Date("2026-99-99T00:00:00")` returns `Invalid Date`, causing the `isOverdue()` function to return `false` silently instead of throwing — masking the data corruption.
- **Fix:** Replace the regex with a stricter one and add a `Date` parse check:
  ```js
  const dateRegex = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
  // Then in the schema:
  .refine((val) => {
    const d = new Date(val);
    return !isNaN(d.getTime());
  }, 'due_date must be a valid calendar date')
  ```

---

### BUG-004 — `parseInt(req.params.id)` NaN Not Explicitly Handled

- **Severity:** Low
- **Location:** `server/src/controllers/tasks.js:34, 55, 70, 83, 96`
- **Branch:** backend
- **Description:** `parseInt(req.params.id, 10)` returns `NaN` when `:id` is not a valid integer (e.g., `/api/tasks/abc`, `/api/tasks/1.5`, `/api/tasks/undefined`). `NaN` is then passed to the repository. SQLite's `WHERE id = NaN` matches no rows, so the controller returns a `404 TASK_NOT_FOUND` — semantically incorrect (the input is malformed, not absent).
- **Impact:** Clients receive a misleading `404` instead of a `400 Bad Request` for clearly invalid IDs. Logging also becomes harder to interpret. Masking input validation bugs.
- **Fix:**
  ```js
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(400).json({ error: { code: 'INVALID_ID', message: 'id must be a positive integer' } });
  }
  ```

---

### BUG-005 — DB Migration Failure Crashes Process with Raw Stack Trace

- **Severity:** Medium
- **Location:** `server/src/db/index.js:12-14`
- **Branch:** backend
- **Description:** `db.exec(migration)` is called synchronously at module load time. If it throws (e.g. corrupt migration file, disk full, migration SQL syntax error), the exception propagates uncaught and kills the Node.js process with a raw stack trace output. There is no error handling, no graceful message, and no `process.exit(1)` call.
- **Impact:** In a CI/CD or container environment, a failed migration silently fails to start the app with an unstructured error message, making diagnostics difficult. If the migration is partially applied (e.g. table created but index fails), the database could be in an inconsistent state.
- **Fix:**
  ```js
  try {
    db.exec(migration);
  } catch (err) {
    console.error('FATAL: Database migration failed:', err.message);
    process.exit(1);
  }
  ```

---

### BUG-006 — `err.message` Exposed Verbatim in 500 Error Responses

- **Severity:** Low
- **Location:** `server/src/app.js:17-24`
- **Branch:** backend
- **Description:** The centralised error handler returns `err.message` directly in the response body: `message: err.message || 'An unexpected error occurred'`. SQLite errors can contain internal details such as file paths (`SQLITE_CANTOPEN: unable to open database file at /home/user/.../todo.db`), table names, or column names.
- **Impact:** Leaks server-side implementation details to API consumers. Not exploitable in isolation, but reduces security posture and aids reconnaissance.
- **Fix:**
  ```js
  const isDev = process.env.NODE_ENV !== 'production';
  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: isDev ? (err.message || 'An unexpected error occurred') : 'An unexpected error occurred',
    },
  });
  ```

---

### BUG-007 — No React Error Boundary

- **Severity:** High
- **Location:** `client/src/App.jsx` (no ErrorBoundary present anywhere)
- **Branch:** frontend
- **Description:** There is no `ErrorBoundary` component in the React tree. Any synchronous render-time exception in any component (e.g., accessing a property on `null`, a key missing from a task object) will cause the entire React tree to unmount, leaving the user with a completely blank white page and no recovery path.
- **Impact:** Complete app crash for users on any unexpected runtime error. This is a production reliability risk, especially as the app evolves and new components are added.
- **Fix:** Create an `ErrorBoundary` class component and wrap the app root:
  ```jsx
  class ErrorBoundary extends React.Component {
    state = { hasError: false };
    static getDerivedStateFromError() { return { hasError: true }; }
    render() {
      return this.state.hasError
        ? <div className="p-4 text-red-600">Something went wrong. Please refresh.</div>
        : this.props.children;
    }
  }
  // In main.jsx:
  <ErrorBoundary><App /></ErrorBoundary>
  ```

---

### BUG-008 — TaskForm State Not Cleared When Editing Is Cancelled

- **Severity:** Low
- **Location:** `client/src/components/TaskForm.jsx:11-17`
- **Branch:** frontend
- **Description:** The `useEffect` that populates the form with `initialValues` only runs when `initialValues` is truthy. When the user clicks "Cancel" (which calls `setEditingTask(null)`), `initialValues` becomes `null` and the effect runs but does nothing — the `if (initialValues)` guard skips the reset. The form retains the edited values.
- **Impact:** After cancelling an edit, clicking "Add Task" submits the previously edited task's values. Users will experience unexpected pre-filled fields in what appears to be the "new task" form.
- **Fix:**
  ```js
  useEffect(() => {
    if (initialValues) {
      setTitle(initialValues.title || '');
      setDescription(initialValues.description || '');
      setDueDate(initialValues.due_date || '');
    } else {
      setTitle('');
      setDescription('');
      setDueDate('');
    }
  }, [initialValues]);
  ```

---

### BUG-009 — No Loading State During API Fetch

- **Severity:** Medium
- **Location:** `client/src/App.jsx:14-20`
- **Branch:** frontend
- **Description:** `fetchTasks` is an async function, but no loading state is tracked. While the fetch is in-flight, the `tasks` array is empty, causing `TaskList` to render the "No tasks yet. Add one above!" empty state — even though tasks exist on the server.
- **Impact:** On page load and every filter change, users briefly see the empty state before tasks appear. On slow networks (or a slow disk-based SQLite read), this could last several seconds, causing user confusion.
- **Fix:**
  ```js
  const [isLoading, setIsLoading] = useState(true);
  // In fetchTasks:
  setIsLoading(true);
  try { ... } finally { setIsLoading(false); }
  // In render: if (isLoading) return <Spinner />;
  ```

---

### BUG-010 — Potential State Update After Unmount

- **Severity:** Low
- **Location:** `client/src/App.jsx:14-20`
- **Branch:** frontend
- **Description:** `fetchTasks` is called inside a `useEffect`, but there is no cleanup using `AbortController`. If the component unmounts while a fetch is in-flight (e.g. during testing, HMR, or future routing), `setTasks(data)` and `setError(...)` will be called on an unmounted component. In React 18 strict mode, this generates a console warning and may cause subtle bugs.
- **Impact:** Console warnings during development; potential state update on stale component reference. Low risk in production single-page app, but becomes more relevant if routing is added.
- **Fix:**
  ```js
  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const data = await api.getTasks(filter === 'all' ? undefined : filter, { signal: controller.signal });
        setTasks(data);
      } catch (err) {
        if (err.name !== 'AbortError') setError(err.message);
      }
    };
    load();
    return () => controller.abort();
  }, [filter]);
  ```

---

### BUG-011 — Backend Tests Missing: `PUT /tasks/:id` Not Found Case

- **Severity:** Medium
- **Location:** `server/tests/tasks.test.js`
- **Branch:** backend
- **Description:** The test suite does not test `PUT /tasks/99999` (updating a non-existent task). This is a spec-mandated `404` response path that is implemented in the controller but has zero test coverage.
- **Impact:** If the 404 path for PUT is broken (e.g. a future refactor accidentally removes the null check), no test will catch it.
- **Fix:** Add a test:
  ```js
  test('PUT /tasks/:id returns 404 for unknown id', async () => {
    const { status, body } = await req('PUT', '/tasks/99999', { title: 'X', status: 'pending' });
    assert.equal(status, 404);
    assert.equal(body.error.code, 'TASK_NOT_FOUND');
  });
  ```

---

### BUG-012 — Backend Tests Missing: `DELETE /tasks/:id` Not Found Case

- **Severity:** Medium
- **Location:** `server/tests/tasks.test.js`
- **Branch:** backend
- **Description:** The test suite does not test `DELETE /tasks/99999` (deleting a non-existent task). The 404 path is implemented and specified but not tested.
- **Impact:** Same as BUG-011 — silent regression risk if the null check is removed.
- **Fix:** Add a test:
  ```js
  test('DELETE /tasks/:id returns 404 for unknown id', async () => {
    const { status, body } = await req('DELETE', '/tasks/99999');
    assert.equal(status, 404);
    assert.equal(body.error.code, 'TASK_NOT_FOUND');
  });
  ```

---

### BUG-013 — Frontend: No App-Level Integration Tests

- **Severity:** Info
- **Location:** `client/src/` (no `App.test.jsx` exists)
- **Branch:** frontend
- **Description:** The `App.jsx` component — which orchestrates all state, all API calls, and all user interactions — has zero test coverage. All frontend tests are shallow unit tests on individual components. There are no integration tests verifying that creating a task causes it to appear in the list, that deleting a task removes it, or that API errors surface to the user.
- **Impact:** Core user flows are not tested. A breaking change in `App.jsx`'s `handleCreateTask`, `handleDeleteTask`, or error handling logic would not be caught by the test suite.
- **Fix:** Add `client/src/__tests__/App.test.jsx` using the existing `__mocks__/api.js`. Test at minimum:
  1. App loads → tasks from mock are rendered
  2. Create task → appears in list
  3. Delete task → removed from list
  4. API error → error banner shown

---

## Summary by Severity

| Severity | Count | Bug IDs                                      |
|----------|-------|----------------------------------------------|
| High     | 2     | BUG-001 (open CORS), BUG-007 (no error boundary) |
| Medium   | 5     | BUG-002 (status unvalidated), BUG-003 (bad date regex), BUG-005 (migration crash), BUG-009 (no loading state), BUG-011, BUG-012 (missing test cases) |
| Low      | 4     | BUG-004 (parseInt NaN), BUG-006 (err.message exposed), BUG-008 (form not reset), BUG-010 (unmount race) |
| Info     | 1     | BUG-013 (no App integration tests)           |

> **No SQL injection vulnerabilities found.** All queries are fully parameterised.  
> **No XSS vulnerabilities found.** No use of `dangerouslySetInnerHTML`.  
> **No hardcoded secrets or credentials found.**
