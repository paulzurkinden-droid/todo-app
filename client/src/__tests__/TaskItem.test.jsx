import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TaskItem from '../components/TaskItem';

const baseTask = {
  id: 1,
  title: 'Test Task',
  description: 'Task description',
  status: 'pending',
  due_date: null,
  created_at: '2026-03-25T10:00:00.000Z',
  updated_at: '2026-03-25T10:00:00.000Z',
};

describe('TaskItem', () => {
  it('renders task title and description', () => {
    render(<TaskItem task={baseTask} onToggle={() => {}} onEdit={() => {}} onDelete={() => {}} />);
    expect(screen.getByText('Test Task')).toBeInTheDocument();
    expect(screen.getByText('Task description')).toBeInTheDocument();
  });

  it('checkbox is unchecked when status is pending', () => {
    render(<TaskItem task={baseTask} onToggle={() => {}} onEdit={() => {}} onDelete={() => {}} />);
    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).not.toBeChecked();
  });

  it('checkbox is checked when status is done', () => {
    const doneTask = { ...baseTask, status: 'done' };
    render(<TaskItem task={doneTask} onToggle={() => {}} onEdit={() => {}} onDelete={() => {}} />);
    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).toBeChecked();
  });

  it('clicking checkbox calls onToggle with task id and current status', async () => {
    const user = userEvent.setup();
    const mockToggle = vi.fn();
    render(<TaskItem task={baseTask} onToggle={mockToggle} onEdit={() => {}} onDelete={() => {}} />);
    await user.click(screen.getByRole('checkbox'));
    expect(mockToggle).toHaveBeenCalledWith(1, 'pending');
  });

  it('clicking delete (after confirm) calls onDelete with task id', async () => {
    const user = userEvent.setup();
    const mockDelete = vi.fn();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<TaskItem task={baseTask} onToggle={() => {}} onEdit={() => {}} onDelete={mockDelete} />);
    await user.click(screen.getByRole('button', { name: /delete/i }));
    expect(mockDelete).toHaveBeenCalledWith(1);
    vi.restoreAllMocks();
  });

  it('overdue task shows red indicator', () => {
    const overdueTask = { ...baseTask, due_date: '2020-01-01', status: 'pending' };
    render(<TaskItem task={overdueTask} onToggle={() => {}} onEdit={() => {}} onDelete={() => {}} />);
    expect(screen.getByTestId('overdue-indicator')).toBeInTheDocument();
    expect(screen.getByTestId('overdue-indicator')).toHaveClass('text-red-500');
  });
});
