import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FilterBar from '../components/FilterBar';

describe('FilterBar', () => {
  it('renders All, Pending, Done buttons', () => {
    render(<FilterBar filter="all" onFilterChange={() => {}} />);
    expect(screen.getByText('All')).toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.getByText('Done')).toBeInTheDocument();
  });

  it('calls onFilterChange with "done" when Done is clicked', async () => {
    const user = userEvent.setup();
    const mockChange = vi.fn();
    render(<FilterBar filter="all" onFilterChange={mockChange} />);
    await user.click(screen.getByText('Done'));
    expect(mockChange).toHaveBeenCalledWith('done');
  });

  it('active filter button has the active style class', () => {
    render(<FilterBar filter="pending" onFilterChange={() => {}} />);
    const pendingBtn = screen.getByText('Pending');
    expect(pendingBtn).toHaveClass('bg-blue-600');
    expect(pendingBtn).toHaveClass('text-white');
  });
});
