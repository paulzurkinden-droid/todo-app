import { render, screen } from '@testing-library/react';
import TaskList from '../components/TaskList';

const sampleTasks = [
  { id: 1, title: 'Task One', description: '', status: 'pending', due_date: null, created_at: '', updated_at: '' },
  { id: 2, title: 'Task Two', description: 'Some desc', status: 'done', due_date: null, created_at: '', updated_at: '' },
];

describe('TaskList', () => {
  it('shows empty state when tasks array is empty', () => {
    render(<TaskList tasks={[]} onToggle={() => {}} onEdit={() => {}} onDelete={() => {}} />);
    expect(screen.getByText(/no tasks yet/i)).toBeInTheDocument();
  });

  it('renders a TaskItem for each task in the array', () => {
    render(<TaskList tasks={sampleTasks} onToggle={() => {}} onEdit={() => {}} onDelete={() => {}} />);
    expect(screen.getByText('Task One')).toBeInTheDocument();
    expect(screen.getByText('Task Two')).toBeInTheDocument();
  });
});
