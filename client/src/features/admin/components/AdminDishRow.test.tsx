import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { AdminDishRow } from './AdminDishRow';
import type { Dish } from '../../menu/types';

const mockDish: Dish = {
  id: '1',
  name: 'Pad Thai',
  description: 'Classic Thai noodles',
  price: '12.99',
  category: 'NOODLES',
  image: '/images/pad-thai.jpg',
  isAvailable: true,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
};

describe('AdminDishRow', () => {
  it('renders dish name', () => {
    render(<AdminDishRow dish={mockDish} />);
    expect(screen.getByText('Pad Thai')).toBeInTheDocument();
  });

  it('renders dish image thumbnail', () => {
    render(<AdminDishRow dish={mockDish} />);
    const img = screen.getByRole('img', { name: 'Pad Thai' });
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('src', '/images/pad-thai.jpg');
  });

  it('renders formatted price', () => {
    render(<AdminDishRow dish={mockDish} />);
    expect(screen.getByText('$12.99')).toBeInTheDocument();
  });

  it('renders category badge', () => {
    render(<AdminDishRow dish={mockDish} />);
    expect(screen.getByText('NOODLES')).toBeInTheDocument();
  });

  it('renders availability toggle switch', () => {
    render(<AdminDishRow dish={mockDish} />);
    expect(screen.getByRole('switch', { name: /toggle availability/i })).toBeInTheDocument();
  });

  it('toggle switch is ON when dish is available', () => {
    render(<AdminDishRow dish={mockDish} />);
    const toggle = screen.getByRole('switch', { name: /toggle availability/i });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
  });

  it('toggle switch is OFF when dish is not available', () => {
    const unavailableDish = { ...mockDish, isAvailable: false };
    render(<AdminDishRow dish={unavailableDish} />);
    const toggle = screen.getByRole('switch', { name: /toggle availability/i });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
  });

  it('calls onToggleAvailability when toggle is clicked', async () => {
    const onToggleAvailability = vi.fn();
    const user = userEvent.setup();

    render(<AdminDishRow dish={mockDish} onToggleAvailability={onToggleAvailability} />);
    await user.click(screen.getByRole('switch', { name: /toggle availability/i }));

    expect(onToggleAvailability).toHaveBeenCalledWith(mockDish.id, false);
  });

  it('calls onToggleAvailability with true when toggling unavailable dish', async () => {
    const unavailableDish = { ...mockDish, isAvailable: false };
    const onToggleAvailability = vi.fn();
    const user = userEvent.setup();

    render(<AdminDishRow dish={unavailableDish} onToggleAvailability={onToggleAvailability} />);
    await user.click(screen.getByRole('switch', { name: /toggle availability/i }));

    expect(onToggleAvailability).toHaveBeenCalledWith(unavailableDish.id, true);
  });

  it('shows loading spinner when isToggling is true', () => {
    render(<AdminDishRow dish={mockDish} isToggling={true} />);
    expect(screen.getByTestId('toggle-loading')).toBeInTheDocument();
  });

  it('disables toggle when isToggling is true', () => {
    render(<AdminDishRow dish={mockDish} isToggling={true} />);
    const toggle = screen.getByRole('switch', { name: /toggle availability/i });
    expect(toggle).toBeDisabled();
  });

  it('shows In Stock label when dish is available', () => {
    render(<AdminDishRow dish={mockDish} />);
    expect(screen.getByText('In Stock')).toBeInTheDocument();
  });

  it('shows Out of Stock label when dish is not available', () => {
    const unavailableDish = { ...mockDish, isAvailable: false };
    render(<AdminDishRow dish={unavailableDish} />);
    expect(screen.getByText('Out of Stock')).toBeInTheDocument();
  });

  it('renders Edit button', () => {
    render(<AdminDishRow dish={mockDish} />);
    expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
  });

  it('renders Delete button', () => {
    render(<AdminDishRow dish={mockDish} />);
    expect(screen.getByRole('button', { name: /delete/i })).toBeInTheDocument();
  });

  it('calls onEdit when Edit button is clicked', async () => {
    const onEdit = vi.fn();
    const user = userEvent.setup();

    render(<AdminDishRow dish={mockDish} onEdit={onEdit} />);
    await user.click(screen.getByRole('button', { name: /edit/i }));

    expect(onEdit).toHaveBeenCalledWith(mockDish);
  });

  it('calls onDelete when Delete button is clicked', async () => {
    const onDelete = vi.fn();
    const user = userEvent.setup();

    render(<AdminDishRow dish={mockDish} onDelete={onDelete} />);
    await user.click(screen.getByRole('button', { name: /delete/i }));

    expect(onDelete).toHaveBeenCalledWith(mockDish);
  });

  it('toggle switch uses golden yellow color when ON (available)', () => {
    render(<AdminDishRow dish={mockDish} />);
    const toggle = screen.getByRole('switch', { name: /toggle availability/i });
    expect(toggle).toHaveClass('bg-[#FFB800]');
  });

  it('toggle switch uses gray color when OFF (unavailable)', () => {
    const unavailableDish = { ...mockDish, isAvailable: false };
    render(<AdminDishRow dish={unavailableDish} />);
    const toggle = screen.getByRole('switch', { name: /toggle availability/i });
    expect(toggle).toHaveClass('bg-gray-200');
  });
});
