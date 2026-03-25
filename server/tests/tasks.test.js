'use strict';

// Must set DB_PATH before any require that loads the db module
process.env.DB_PATH = ':memory:';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

// Load app after env is set
const app = require('../src/app');

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://localhost:${port}/api`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

// Helper
async function req(method, path, body) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  const res = await fetch(`${baseUrl}${path}`, {
    ...opts,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let json = null;
  const text = await res.text();
  try {
    json = JSON.parse(text);
  } catch (_) {
    // no body (204)
  }
  return { status: res.status, body: json };
}

test('GET /tasks returns empty array initially', async () => {
  const { status, body } = await req('GET', '/tasks');
  assert.equal(status, 200);
  assert.ok(Array.isArray(body));
  assert.equal(body.length, 0);
});

let createdTaskId;

test('POST /tasks creates a task and returns 201 with correct fields', async () => {
  const { status, body } = await req('POST', '/tasks', {
    title: 'Buy groceries',
    description: 'Milk, eggs, bread',
    due_date: '2026-03-30',
  });
  assert.equal(status, 201);
  assert.ok(body.id);
  assert.equal(body.title, 'Buy groceries');
  assert.equal(body.description, 'Milk, eggs, bread');
  assert.equal(body.status, 'pending');
  assert.equal(body.due_date, '2026-03-30');
  assert.ok(body.created_at);
  assert.ok(body.updated_at);
  createdTaskId = body.id;
});

test('POST /tasks returns 422 when title is missing', async () => {
  const { status, body } = await req('POST', '/tasks', {
    description: 'No title here',
  });
  assert.equal(status, 422);
  assert.equal(body.error.code, 'VALIDATION_ERROR');
  assert.ok(body.error.fields);
  assert.ok(body.error.fields.title);
});

test('GET /tasks/:id returns the created task', async () => {
  const { status, body } = await req('GET', `/tasks/${createdTaskId}`);
  assert.equal(status, 200);
  assert.equal(body.id, createdTaskId);
  assert.equal(body.title, 'Buy groceries');
});

test('GET /tasks/:id returns 404 for unknown id', async () => {
  const { status, body } = await req('GET', '/tasks/99999');
  assert.equal(status, 404);
  assert.equal(body.error.code, 'TASK_NOT_FOUND');
});

test('PUT /tasks/:id updates all fields and returns updated task', async () => {
  const { status, body } = await req('PUT', `/tasks/${createdTaskId}`, {
    title: 'Buy groceries (updated)',
    description: 'Milk, eggs, bread, butter',
    status: 'done',
    due_date: '2026-04-01',
  });
  assert.equal(status, 200);
  assert.equal(body.id, createdTaskId);
  assert.equal(body.title, 'Buy groceries (updated)');
  assert.equal(body.description, 'Milk, eggs, bread, butter');
  assert.equal(body.status, 'done');
  assert.equal(body.due_date, '2026-04-01');
});

test('PATCH /tasks/:id/status toggles status', async () => {
  // Current status is 'done', toggle to 'pending'
  const { status, body } = await req('PATCH', `/tasks/${createdTaskId}/status`, {
    status: 'pending',
  });
  assert.equal(status, 200);
  assert.equal(body.status, 'pending');
  assert.equal(body.id, createdTaskId);
});

test('DELETE /tasks/:id returns 204 and task is gone', async () => {
  const { status } = await req('DELETE', `/tasks/${createdTaskId}`);
  assert.equal(status, 204);

  // Verify it's gone
  const { status: getStatus, body: getBody } = await req('GET', `/tasks/${createdTaskId}`);
  assert.equal(getStatus, 404);
  assert.equal(getBody.error.code, 'TASK_NOT_FOUND');
});

test('GET /tasks?status=done filters correctly', async () => {
  // Create two tasks, one pending, one done
  const { body: t1 } = await req('POST', '/tasks', { title: 'Task pending' });
  const { body: t2 } = await req('POST', '/tasks', { title: 'Task done' });

  // Mark t2 as done
  await req('PATCH', `/tasks/${t2.id}/status`, { status: 'done' });

  const { status, body } = await req('GET', '/tasks?status=done');
  assert.equal(status, 200);
  assert.ok(Array.isArray(body));
  const ids = body.map((t) => t.id);
  assert.ok(ids.includes(t2.id));
  assert.ok(!ids.includes(t1.id));
  // All returned tasks must have status=done
  for (const task of body) {
    assert.equal(task.status, 'done');
  }
});
