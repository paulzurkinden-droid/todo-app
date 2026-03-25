// In-memory mock for api service
let tasks = [];
let nextId = 1;

export function __resetTasks() {
  tasks = [];
  nextId = 1;
}

function makeError(message, code, status) {
  return Object.assign(new Error(message), { code, status });
}

function findTask(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) throw makeError(`Task with id ${id} does not exist`, 'TASK_NOT_FOUND', 404);
  return task;
}

export const api = {
  getTasks: (status) => {
    const filtered = status ? tasks.filter((t) => t.status === status) : [...tasks];
    return Promise.resolve(filtered);
  },

  getTask: (id) => {
    return Promise.resolve(findTask(id));
  },

  createTask: (data) => {
    const now = new Date().toISOString();
    const task = {
      id: nextId++,
      title: data.title,
      description: data.description || '',
      status: 'pending',
      due_date: data.due_date || null,
      created_at: now,
      updated_at: now,
    };
    tasks.push(task);
    return Promise.resolve({ ...task });
  },

  updateTask: (id, data) => {
    const task = findTask(id);
    task.title = data.title ?? task.title;
    task.description = data.description ?? task.description;
    task.status = data.status ?? task.status;
    task.due_date = data.due_date !== undefined ? data.due_date : task.due_date;
    task.updated_at = new Date().toISOString();
    return Promise.resolve({ ...task });
  },

  patchStatus: (id, status) => {
    const task = findTask(id);
    task.status = status;
    task.updated_at = new Date().toISOString();
    return Promise.resolve({ ...task });
  },

  deleteTask: (id) => {
    findTask(id); // throws if not found
    tasks = tasks.filter((t) => t.id !== id);
    return Promise.resolve(null);
  },
};
