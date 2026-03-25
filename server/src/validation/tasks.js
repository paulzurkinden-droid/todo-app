'use strict';

const { z } = require('zod');

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const createTaskSchema = z.object({
  title: z.string().min(1, 'title is required').max(255, 'title must be at most 255 characters'),
  description: z.string().max(2000, 'description must be at most 2000 characters').optional(),
  due_date: z
    .string()
    .regex(dateRegex, 'due_date must be in YYYY-MM-DD format')
    .nullable()
    .optional(),
});

const updateTaskSchema = z.object({
  title: z.string().min(1, 'title is required').max(255, 'title must be at most 255 characters'),
  description: z.string().max(2000, 'description must be at most 2000 characters').optional(),
  status: z.enum(['pending', 'done'], {
    errorMap: () => ({ message: 'status must be pending or done' }),
  }),
  due_date: z
    .string()
    .regex(dateRegex, 'due_date must be in YYYY-MM-DD format')
    .nullable()
    .optional(),
});

const patchStatusSchema = z.object({
  status: z.enum(['pending', 'done'], {
    errorMap: () => ({ message: 'status must be pending or done' }),
  }),
});

module.exports = { createTaskSchema, updateTaskSchema, patchStatusSchema };
