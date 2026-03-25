import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TaskForm from '../components/TaskForm';

describe('TaskForm', () => {
  it('renders title, description, and due_date inputs', () => {
    render(<TaskForm onSubmit={() => {}} />);
    expect(screen.getByLabelText(/title/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/description/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/due date/i)).toBeInTheDocument();
  });

  it('shows validation error when title is empty on submit', async () => {
    const user = userEvent.setup();
    render(<TaskForm onSubmit={() => {}} />);
    await user.click(screen.getByRole('button', { name: /add task/i }));
    expect(await screen.findByText(/title is required/i)).toBeInTheDocument();
  });

  it('calls onSubmit with correct data when valid title is provided', async () => {
    const user = userEvent.setup();
    const mockSubmit = vi.fn();
    render(<TaskForm onSubmit={mockSubmit} />);

    await user.type(screen.getByLabelText(/title/i), 'Test Task');
    await user.type(screen.getByLabelText(/description/i), 'A description');
    await user.click(screen.getByRole('button', { name: /add task/i }));

    expect(mockSubmit).toHaveBeenCalledWith({
      title: 'Test Task',
      description: 'A description',
      due_date: null,
    });
  });

  it('edit mode: pre-fills fields from initialValues and shows Update button', () => {
    const initial = {
      id: 1,
      title: 'Existing Task',
      description: 'Existing description',
      due_date: '2026-04-01',
      status: 'pending',
    };
    render(<TaskForm onSubmit={() => {}} initialValues={initial} onCancel={() => {}} />);

    expect(screen.getByDisplayValue('Existing Task')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Existing description')).toBeInTheDocument();
    expect(screen.getByDisplayValue('2026-04-01')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /update/i })).toBeInTheDocument();
  });
});
