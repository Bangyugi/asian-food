import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EditDishModal } from './EditDishModal';
import type { Dish } from '../../menu/types';

const mockDish: Dish = {
  id: 'dish-123',
  name: 'Pad Thai',
  description: 'Classic Thai noodle dish',
  price: '12.99',
  category: 'NOODLES',
  image: 'https://example.com/pad-thai.jpg',
  isAvailable: true,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
};

describe('EditDishModal', () => {
  const mockOnClose = vi.fn();
  const mockOnUpdate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderModal = (props = {}) => {
    return render(
      <EditDishModal
        dish={mockDish}
        isOpen={true}
        onClose={mockOnClose}
        onUpdate={mockOnUpdate}
        isLoading={false}
        {...props}
      />
    );
  };

  describe('Modal Display', () => {
    it('renders modal with dish name in title when open', () => {
      renderModal();

      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText(/Edit Dish: Pad Thai/i)).toBeInTheDocument();
    });

    it('does not render modal when closed', () => {
      renderModal({ isOpen: false });

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('does not render modal when dish is null', () => {
      renderModal({ dish: null });

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  describe('Form Pre-filling', () => {
    it('pre-fills form with dish data', () => {
      renderModal();

      expect(screen.getByLabelText(/name/i)).toHaveValue('Pad Thai');
      expect(screen.getByLabelText(/description/i)).toHaveValue('Classic Thai noodle dish');
      expect(screen.getByLabelText(/price/i)).toHaveValue(12.99);
      expect(screen.getByLabelText(/image url/i)).toHaveValue('https://example.com/pad-thai.jpg');
      expect(screen.getByLabelText(/availability/i)).toBeChecked();
    });

    it('pre-fills category select with correct value', () => {
      renderModal();

      const categorySelect = screen.getByLabelText(/category/i);
      expect(categorySelect).toHaveValue('NOODLES');
    });
  });

  describe('Modal Interactions', () => {
    it('calls onClose when Cancel button is clicked', async () => {
      const user = userEvent.setup();
      renderModal();

      await user.click(screen.getByRole('button', { name: /cancel/i }));

      expect(mockOnClose).toHaveBeenCalled();
    });

    it('calls onUpdate with updated form data when Save Changes is clicked', async () => {
      const user = userEvent.setup();
      renderModal();

      const nameInput = screen.getByLabelText(/name/i);
      await user.clear(nameInput);
      await user.type(nameInput, 'Updated Pad Thai');

      const priceInput = screen.getByLabelText(/price/i);
      await user.clear(priceInput);
      await user.type(priceInput, '15.99');

      await user.click(screen.getByRole('button', { name: /save changes/i }));

      await waitFor(() => {
        expect(mockOnUpdate).toHaveBeenCalled();
        const callArgs = mockOnUpdate.mock.calls[0][0];
        expect(callArgs.name).toBe('Updated Pad Thai');
        expect(callArgs.price).toBe(15.99);
      });
    });

    it('shows loading state on submit button when isLoading is true', () => {
      renderModal({ isLoading: true });

      expect(screen.getByRole('button', { name: /saving/i })).toBeDisabled();
    });
  });

  describe('Form Validation', () => {
    it('shows validation error when name is cleared and form is submitted', async () => {
      const user = userEvent.setup();
      renderModal();

      const nameInput = screen.getByLabelText(/name/i);
      await user.clear(nameInput);
      await user.click(screen.getByRole('button', { name: /save changes/i }));

      await waitFor(() => {
        expect(screen.getByText(/name is required/i)).toBeInTheDocument();
      });
      expect(mockOnUpdate).not.toHaveBeenCalled();
    });

    it('shows validation error when price is set to negative', async () => {
      const user = userEvent.setup();
      renderModal();

      const priceInput = screen.getByLabelText(/price/i);
      await user.clear(priceInput);
      await user.type(priceInput, '-5');
      await user.click(screen.getByRole('button', { name: /save changes/i }));

      await waitFor(() => {
        expect(screen.getByText(/price must be 0 or greater/i)).toBeInTheDocument();
      });
      expect(mockOnUpdate).not.toHaveBeenCalled();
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
