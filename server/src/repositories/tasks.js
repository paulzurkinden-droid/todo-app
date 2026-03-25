'use strict';

const db = require('../db');

/**
 * Find all tasks, optionally filtered by status.
 * @param {string|undefined} status
 * @returns {Array}
 */
function findAll(status) {
  if (status) {
    return db.prepare('SELECT * FROM tasks WHERE status = ? ORDER BY created_at DESC').all(status);
  }
  return db.prepare('SELECT * FROM tasks ORDER BY created_at DESC').all();
}

/**
 * Find a single task by ID.
 * @param {number} id
 * @returns {Object|null}
 */
function findById(id) {
  return db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) || null;
}

/**
 * Create a new task.
 * @param {{ title: string, description?: string, due_date?: string|null }} data
 * @returns {Object} inserted row
 */
function create(data) {
  const { title, description = '', due_date = null } = data;
  const stmt = db.prepare(
    'INSERT INTO tasks (title, description, due_date) VALUES (?, ?, ?)'
  );
  const result = stmt.run(title, description, due_date);
  return findById(result.lastInsertRowid);
}

/**
 * Full update of a task.
 * @param {number} id
 * @param {{ title: string, description?: string, status: string, due_date?: string|null }} data
 * @returns {Object|null}
 */
function update(id, data) {
  const { title, description = '', status, due_date = null } = data;
  const stmt = db.prepare(
    `UPDATE tasks
     SET title = ?, description = ?, status = ?, due_date = ?, updated_at = datetime('now')
     WHERE id = ?`
  );
  const result = stmt.run(title, description, status, due_date, id);
  if (result.changes === 0) return null;
  return findById(id);
}

/**
 * Partial update — status only.
 * @param {number} id
 * @param {string} status
 * @returns {Object|null}
 */
function updateStatus(id, status) {
  const stmt = db.prepare(
    `UPDATE tasks SET status = ?, updated_at = datetime('now') WHERE id = ?`
  );
  const result = stmt.run(status, id);
  if (result.changes === 0) return null;
  return findById(id);
}

/**
 * Delete a task by ID.
 * @param {number} id
 * @returns {boolean}
 */
function remove(id) {
  const result = db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
  return result.changes > 0;
}

module.exports = { findAll, findById, create, update, updateStatus, remove };
