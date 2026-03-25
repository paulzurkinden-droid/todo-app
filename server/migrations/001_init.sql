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
