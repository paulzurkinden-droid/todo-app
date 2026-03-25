export default function TaskItem({ task, onToggle, onEdit, onDelete }) {
  const isDone = task.status === 'done';

  const isOverdue = () => {
    if (!task.due_date || isDone) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(task.due_date + 'T00:00:00');
    return due < today;
  };

  const handleDelete = () => {
    if (window.confirm(`Delete "${task.title}"?`)) {
      onDelete(task.id);
    }
  };

  return (
    <div className="flex items-start gap-3 bg-white rounded-xl shadow-sm border border-gray-100 px-4 py-3 mb-2">
      <input
        type="checkbox"
        checked={isDone}
        onChange={() => onToggle(task.id, task.status)}
        className="mt-1 h-4 w-4 accent-blue-600 cursor-pointer flex-shrink-0"
        aria-label={`Mark "${task.title}" as ${isDone ? 'pending' : 'done'}`}
      />

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`text-sm font-medium ${
              isDone ? 'line-through text-gray-400' : 'text-gray-800'
            }`}
          >
            {task.title}
          </span>
          <span
            className={`text-xs px-2 py-0.5 rounded-full font-medium ${
              isDone
                ? 'bg-green-100 text-green-700'
                : 'bg-gray-100 text-gray-500'
            }`}
          >
            {task.status}
          </span>
        </div>

        {task.description && (
          <p className="text-xs text-gray-500 mt-0.5 truncate">{task.description}</p>
        )}

        {task.due_date && (
          <p
            className={`text-xs mt-0.5 font-medium ${
              isOverdue() ? 'text-red-500' : 'text-gray-400'
            }`}
            data-testid={isOverdue() ? 'overdue-indicator' : 'due-date'}
          >
            Due: {task.due_date}
            {isOverdue() && ' ⚠ Overdue'}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        <button
          onClick={() => onEdit(task)}
          className="text-xs text-blue-500 hover:text-blue-700 px-2 py-1 rounded hover:bg-blue-50 transition-colors"
        >
          ✏ Edit
        </button>
        <button
          onClick={handleDelete}
          className="text-xs text-red-400 hover:text-red-600 px-2 py-1 rounded hover:bg-red-50 transition-colors"
        >
          🗑 Delete
        </button>
      </div>
    </div>
  );
}
