'use strict';

const repo = require('../repositories/tasks');
const { createTaskSchema, updateTaskSchema, patchStatusSchema } = require('../validation/tasks');

/**
 * Format Zod validation errors into the API error envelope.
 */
function formatZodError(zodError) {
  const fields = {};
  for (const issue of zodError.issues) {
    const key = issue.path.join('.') || '_root';
    if (!fields[key]) fields[key] = [];
    fields[key].push(issue.message);
  }
  return {
    error: {
      code: 'VALIDATION_ERROR',
      message: zodError.issues[0]?.message || 'Validation failed',
      fields,
    },
  };
}

// GET /api/tasks
function listTasks(req, res, next) {
  try {
    const { status } = req.query;
    const tasks = repo.findAll(status);
    res.json(tasks);
  } catch (err) {
    next(err);
  }
}

// GET /api/tasks/:id
function getTask(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const task = repo.findById(id);
    if (!task) {
      return res.status(404).json({
        error: { code: 'TASK_NOT_FOUND', message: `Task with id ${id} does not exist` },
      });
    }
    res.json(task);
  } catch (err) {
    next(err);
  }
}

// POST /api/tasks
function createTask(req, res, next) {
  try {
    const parsed = createTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json(formatZodError(parsed.error));
    }
    const task = repo.create(parsed.data);
    res.status(201).json(task);
  } catch (err) {
    next(err);
  }
}

// PUT /api/tasks/:id
function updateTask(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const parsed = updateTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json(formatZodError(parsed.error));
    }
    const task = repo.update(id, parsed.data);
    if (!task) {
      return res.status(404).json({
        error: { code: 'TASK_NOT_FOUND', message: `Task with id ${id} does not exist` },
      });
    }
    res.json(task);
  } catch (err) {
    next(err);
  }
}

// PATCH /api/tasks/:id/status
function patchTaskStatus(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const parsed = patchStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json(formatZodError(parsed.error));
    }
    const task = repo.updateStatus(id, parsed.data.status);
    if (!task) {
      return res.status(404).json({
        error: { code: 'TASK_NOT_FOUND', message: `Task with id ${id} does not exist` },
      });
    }
    res.json(task);
  } catch (err) {
    next(err);
  }
}

// DELETE /api/tasks/:id
function deleteTask(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const deleted = repo.remove(id);
    if (!deleted) {
      return res.status(404).json({
        error: { code: 'TASK_NOT_FOUND', message: `Task with id ${id} does not exist` },
      });
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

module.exports = { listTasks, getTask, createTask, updateTask, patchTaskStatus, deleteTask };
