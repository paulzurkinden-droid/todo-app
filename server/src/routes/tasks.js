'use strict';

const { Router } = require('express');
const ctrl = require('../controllers/tasks');

const router = Router();

router.get('/tasks', ctrl.listTasks);
router.get('/tasks/:id', ctrl.getTask);
router.post('/tasks', ctrl.createTask);
router.put('/tasks/:id', ctrl.updateTask);
router.patch('/tasks/:id/status', ctrl.patchTaskStatus);
router.delete('/tasks/:id', ctrl.deleteTask);

module.exports = router;
