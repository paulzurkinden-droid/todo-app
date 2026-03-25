import { useState, useEffect } from 'react';
import { api } from './services/api';
import FilterBar from './components/FilterBar';
import TaskForm from './components/TaskForm';
import TaskList from './components/TaskList';

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState('all');
  const [editingTask, setEditingTask] = useState(null);
  const [error, setError] = useState(null);

  const fetchTasks = async (currentFilter) => {
    try {
      const data = await api.getTasks(currentFilter === 'all' ? undefined : currentFilter);
      setTasks(data);
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    fetchTasks(filter);
  }, [filter]);

  const handleCreateTask = async (data) => {
    try {
      await api.createTask(data);
      await fetchTasks(filter);
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpdateTask = async (data) => {
    try {
      // Full update requires status field too
      await api.updateTask(editingTask.id, { ...data, status: editingTask.status });
      setEditingTask(null);
      await fetchTasks(filter);
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleStatus = async (id, currentStatus) => {
    const newStatus = currentStatus === 'done' ? 'pending' : 'done';
    try {
      await api.patchStatus(id, newStatus);
      await fetchTasks(filter);
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteTask = async (id) => {
    try {
      await api.deleteTask(id);
      await fetchTasks(filter);
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleFilterChange = (newFilter) => {
    setFilter(newFilter);
  };

  return (
    <div className="min-h-screen bg-gray-100 py-10 px-4">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-6 text-center">✅ Todo App</h1>

        {error && (
          <div className="bg-red-50 border border-red-300 text-red-700 text-sm rounded-lg px-4 py-3 mb-4">
            {error}
          </div>
        )}

        <FilterBar filter={filter} onFilterChange={handleFilterChange} />

        <TaskForm
          onSubmit={editingTask ? handleUpdateTask : handleCreateTask}
          initialValues={editingTask}
          onCancel={editingTask ? () => setEditingTask(null) : undefined}
        />

        <TaskList
          tasks={tasks}
          onToggle={handleToggleStatus}
          onEdit={setEditingTask}
          onDelete={handleDeleteTask}
        />
      </div>
    </div>
  );
}
