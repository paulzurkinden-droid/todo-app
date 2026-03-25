# DECISIONS.md — todo-app

Every significant architectural choice is documented here with its rationale and the alternatives that were considered.

---

## 1. SQLite over PostgreSQL / MySQL

**Decision:** Use SQLite as the database engine.

**Rationale:**
- `todo-app` is a single-user, local-first application. There is no need for concurrent multi-process database access.
- SQLite requires zero server setup — the database is a single file, which makes development, testing, and distribution trivially simple.
- `better-sqlite3` provides a synchronous API that integrates cleanly with Express without callback or Promise overhead.

**Alternatives considered:**
- **PostgreSQL** — excellent for production multi-user apps, but heavy for a single-user local tool.
- **MongoDB** — document model offers no advantage over a flat relational table for a simple task list.

**Trade-off:** If the app needs to support multiple simultaneous users or be deployed as a shared service in the future, a migration to PostgreSQL would be required. The repository pattern isolates all SQL so that migration would be straightforward.

---

## 2. `better-sqlite3` over `node-sqlite3`

**Decision:** Use the `better-sqlite3` driver.

**Rationale:**
- Synchronous API eliminates async/await boilerplate for database calls.
- Significantly faster than `node-sqlite3` in benchmarks for read-heavy workloads.
- Prepared statements are first-class citizens, making parameterised queries the default — not an afterthought.

**Trade-off:** Synchronous I/O blocks the Node.js event loop. For a single-user local app this is acceptable; for high-concurrency workloads, an async driver (or moving to Postgres) would be required.

---

## 3. Zod for Input Validation

**Decision:** Use `zod` for request body and query parameter validation.

**Rationale:**
- Schema-first design: validation schemas double as TypeScript type definitions (useful if the project migrates to TypeScript later).
- Produces structured, field-level error messages that the frontend can display inline.
- Lightweight, no code-generation step required.

**Alternatives considered:**
- **`express-validator`** — imperative style, more verbose for complex schemas.
- **`joi`** — mature but heavier; Zod has a simpler API and better TypeScript integration.

---

## 4. Repository Pattern on the Backend

**Decision:** Separate all database access into a dedicated `repository` layer, distinct from controllers.

**Rationale:**
- Controllers stay thin: they parse the request, delegate to the repository, and serialise the response.
- The repository is the single source of truth for SQL; it can be replaced (e.g., swapping SQLite for Postgres) without touching controllers.
- Easier to unit-test: controllers can be tested with a mock repository.

---

## 5. React with Vite (no Next.js)

**Decision:** Use plain React + Vite rather than Next.js or Create React App.

**Rationale:**
- The app has a single page with no SEO requirements, so server-side rendering (Next.js) adds no value.
- Vite provides near-instant HMR and a faster build than Webpack-based CRA.
- Keeps the frontend dependency tree small.

**Alternatives considered:**
- **Next.js** — overkill for a local SPA with a separate API server.
- **Create React App** — deprecated and slow compared to Vite.

---

## 6. No Redux / No External State Manager

**Decision:** Use React's built-in `useState` / `useEffect` for state management.

**Rationale:**
- The task list is a flat collection fetched from a single API endpoint. There are no complex derived states or cross-component subscriptions that would justify Redux or Zustand.
- Keeping state local to `App` keeps the component tree easy to reason about.

**Trade-off:** If the app grows (filters, tags, offline mode, optimistic updates), introducing `useContext` + `useReducer` or a lightweight library like Zustand would be the natural next step.

---

## 7. `PATCH /tasks/:id/status` Dedicated Endpoint

**Decision:** Expose a separate `PATCH` endpoint for toggling task status, in addition to the full `PUT /tasks/:id`.

**Rationale:**
- The most frequent UI action is toggling a checkbox. A dedicated endpoint avoids the frontend having to send the full task payload for a one-field update.
- Follows REST conventions: `PATCH` for partial update, `PUT` for full replacement.
- Reduces payload size and simplifies frontend code for the toggle interaction.

---

## 8. No Authentication in v1

**Decision:** Ship v1 without any authentication or session management.

**Rationale:**
- The app is designed for local, single-user use. Adding auth would increase complexity with no benefit.
- CORS is restricted to `http://localhost:3000` to prevent unintended cross-origin access.

**Future path:** If the app needs to be hosted and shared, JWT-based authentication (e.g., with `jose`) would be added as middleware before the route handlers, with no changes required to the controller or repository layers.

---

## 9. Timestamps Stored as ISO 8601 Text in SQLite

**Decision:** Store `created_at` and `updated_at` as `TEXT` in ISO 8601 format (`YYYY-MM-DDTHH:MM:SS`).

**Rationale:**
- SQLite has no native `DATETIME` type; it stores dates as TEXT, REAL, or INTEGER internally.
- ISO 8601 strings sort lexicographically in the same order as chronologically, making `ORDER BY created_at` correct without type casting.
- The format is directly serialisable to JSON and parseable by JavaScript's `Date` constructor.

---

## 10. Monorepo with Separate `client/` and `server/` Workspaces

**Decision:** Keep frontend and backend in the same repository under separate directories, managed as npm workspaces.

**Rationale:**
- A single repo means one `git clone`, one pull request, and atomic commits that span both layers.
- npm workspaces allow independent `package.json` files (no dependency conflicts) while sharing a single `node_modules` lockfile at the root.
- A root `dev` script starts both with `concurrently`, keeping the developer experience to a single command.

**Alternatives considered:**
- **Separate repos** — more complexity for a small project; forces coordinating two repositories for every feature.
- **Monolith (Express serves the React build)** — simpler for deployment, but couples build pipelines and makes local development slower.
