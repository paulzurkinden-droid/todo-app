'use strict';

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbPath = process.env.DB_PATH || path.join(__dirname, '..', '..', 'todo.db');

const db = new Database(dbPath);

// Run WAL mode for better concurrency
db.pragma('journal_mode = WAL');

// Run migration on startup
const migrationPath = path.join(__dirname, '..', '..', 'migrations', '001_init.sql');
const migration = fs.readFileSync(migrationPath, 'utf8');
db.exec(migration);

module.exports = db;
