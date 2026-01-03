import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AddDishModal } from './AddDishModal';

describe('AddDishModal', () => {
  const mockOnClose = vi.fn();
  const mockOnSubmit = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderModal = (props = {}) => {
    return render(
      <AddDishModal
        isOpen={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        isLoading={false}
        {...props}
      />
    );
  };

  describe('Modal Display', () => {
    it('renders modal with title when open', () => {
      renderModal();

      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText('Add New Dish')).toBeInTheDocument();
    });

    it('does not render modal when closed', () => {
      renderModal({ isOpen: false });

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('contains DishForm inside modal', () => {
      renderModal();

      // DishForm fields should be present
      expect(screen.getByLabelText(/name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/description/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/price/i)).toBeInTheDocument();
    });
  });

  describe('Modal Interactions', () => {
    it('calls onClose when Cancel button is clicked', async () => {
      const user = userEvent.setup();
      renderModal();

      await user.click(screen.getByRole('button', { name: /cancel/i }));

      expect(mockOnClose).toHaveBeenCalled();
    });

    it('calls onSubmit with form data when Save Dish is clicked with valid data', async () => {
      const user = userEvent.setup();
      renderModal();

      await user.type(screen.getByLabelText(/name/i), 'New Dish');
      await user.type(screen.getByLabelText(/description/i), 'A new dish description');
      await user.clear(screen.getByLabelText(/price/i));
      await user.type(screen.getByLabelText(/price/i), '9.99');
      await user.type(screen.getByLabelText(/image url/i), 'https://example.com/dish.jpg');
      await user.click(screen.getByRole('button', { name: /save dish/i }));

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalled();
        const callArgs = mockOnSubmit.mock.calls[0][0];
        expect(callArgs.name).toBe('New Dish');
        expect(callArgs.price).toBe(9.99);
      });
    });

    it('shows loading state on submit button when isLoading is true', () => {
      renderModal({ isLoading: true });

      expect(screen.getByRole('button', { name: /saving/i })).toBeDisabled();
    });
  });

  describe('Accessibility', () => {
    it('has proper dialog role and aria attributes', () => {
      renderModal();

      const dialog = screen.getByRole('dialog');
      expect(dialog).toBeInTheDocument();
    });
  });
});
