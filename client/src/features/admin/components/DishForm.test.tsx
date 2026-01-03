import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DishForm } from './DishForm';

describe('DishForm', () => {
  const mockOnSubmit = vi.fn();
  const mockOnCancel = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderForm = (props = {}) => {
    return render(
      <DishForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        {...props}
      />
    );
  };

  describe('Form Fields', () => {
    it('renders all required form fields', () => {
      renderForm();

      expect(screen.getByLabelText(/name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/description/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/price/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/category/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/image url/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/availability/i)).toBeInTheDocument();
    });

    it('renders Cancel and Save Dish buttons', () => {
      renderForm();

      expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /save dish/i })).toBeInTheDocument();
    });

    it('renders all category options', () => {
      renderForm();

      const categorySelect = screen.getByLabelText(/category/i);
      expect(categorySelect).toBeInTheDocument();

      // Check for category options
      expect(screen.getByRole('option', { name: /noodles/i })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: /rice/i })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: /appetizers/i })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: /soups/i })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: /desserts/i })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: /drinks/i })).toBeInTheDocument();
    });

    it('has availability checked by default', () => {
      renderForm();

      const availabilityCheckbox = screen.getByLabelText(/availability/i);
      expect(availabilityCheckbox).toBeChecked();
    });
  });

  describe('Form Validation', () => {
    it('shows error when name is empty on submit', async () => {
      const user = userEvent.setup();
      renderForm();

      await user.click(screen.getByRole('button', { name: /save dish/i }));

      await waitFor(() => {
        expect(screen.getByText(/name is required/i)).toBeInTheDocument();
      });
      expect(mockOnSubmit).not.toHaveBeenCalled();
    });

    it('shows error when description is empty on submit', async () => {
      const user = userEvent.setup();
      renderForm();

      await user.type(screen.getByLabelText(/name/i), 'Test Dish');
      await user.click(screen.getByRole('button', { name: /save dish/i }));

      await waitFor(() => {
        expect(screen.getByText(/description is required/i)).toBeInTheDocument();
      });
      expect(mockOnSubmit).not.toHaveBeenCalled();
    });

    it('shows error when price is negative', async () => {
      const user = userEvent.setup();
      renderForm();

      await user.type(screen.getByLabelText(/name/i), 'Test Dish');
      await user.type(screen.getByLabelText(/description/i), 'Test description');
      await user.clear(screen.getByLabelText(/price/i));
      await user.type(screen.getByLabelText(/price/i), '-5');
      await user.click(screen.getByRole('button', { name: /save dish/i }));

      await waitFor(() => {
        expect(screen.getByText(/price must be 0 or greater/i)).toBeInTheDocument();
      });
      expect(mockOnSubmit).not.toHaveBeenCalled();
    });

    it('allows price of zero', async () => {
      const user = userEvent.setup();
      renderForm();

      await user.type(screen.getByLabelText(/name/i), 'Free Sample');
      await user.type(screen.getByLabelText(/description/i), 'A free promotional item');
      await user.clear(screen.getByLabelText(/price/i));
      await user.type(screen.getByLabelText(/price/i), '0');
      await user.type(screen.getByLabelText(/image url/i), 'https://example.com/free.jpg');
      await user.click(screen.getByRole('button', { name: /save dish/i }));

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalled();
        expect(mockOnSubmit.mock.calls[0][0].price).toBe(0);
      });
    });

    it('shows error when image URL is empty', async () => {
      const user = userEvent.setup();
      renderForm();

      await user.type(screen.getByLabelText(/name/i), 'Test Dish');
      await user.type(screen.getByLabelText(/description/i), 'Test description');
      await user.clear(screen.getByLabelText(/price/i));
      await user.type(screen.getByLabelText(/price/i), '10.99');
      await user.click(screen.getByRole('button', { name: /save dish/i }));

      await waitFor(() => {
        expect(screen.getByText(/image url is required/i)).toBeInTheDocument();
      });
      expect(mockOnSubmit).not.toHaveBeenCalled();
    });

    it('shows error when image URL is not a valid URL format', async () => {
      const user = userEvent.setup();
      renderForm();

      await user.type(screen.getByLabelText(/name/i), 'Test Dish');
      await user.type(screen.getByLabelText(/description/i), 'Test description');
      await user.clear(screen.getByLabelText(/price/i));
      await user.type(screen.getByLabelText(/price/i), '10.99');
      await user.type(screen.getByLabelText(/image url/i), 'not-a-valid-url');
      await user.click(screen.getByRole('button', { name: /save dish/i }));

      await waitFor(() => {
        expect(screen.getByText(/please enter a valid url/i)).toBeInTheDocument();
      });
      expect(mockOnSubmit).not.toHaveBeenCalled();
    });
  });

  describe('Form Submission', () => {
    it('calls onSubmit with valid data', async () => {
      const user = userEvent.setup();
      renderForm();

      await user.type(screen.getByLabelText(/name/i), 'Pad Thai');
      await user.type(screen.getByLabelText(/description/i), 'Delicious Thai noodles');
      await user.clear(screen.getByLabelText(/price/i));
      await user.type(screen.getByLabelText(/price/i), '12.99');
      await user.selectOptions(screen.getByLabelText(/category/i), 'NOODLES');
      await user.type(screen.getByLabelText(/image url/i), 'https://example.com/pad-thai.jpg');
      await user.click(screen.getByRole('button', { name: /save dish/i }));

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalled();
        const callArgs = mockOnSubmit.mock.calls[0][0];
        expect(callArgs).toEqual({
          name: 'Pad Thai',
          description: 'Delicious Thai noodles',
          price: 12.99,
          category: 'NOODLES',
          image: 'https://example.com/pad-thai.jpg',
          isAvailable: true,
        });
      });
    });

    it('calls onCancel when Cancel button is clicked', async () => {
      const user = userEvent.setup();
      renderForm();

      await user.click(screen.getByRole('button', { name: /cancel/i }));

      expect(mockOnCancel).toHaveBeenCalled();
    });
  });

  describe('Loading State', () => {
    it('disables submit button when loading', () => {
      renderForm({ isLoading: true });

      const submitButton = screen.getByRole('button', { name: /saving/i });
      expect(submitButton).toBeDisabled();
    });

    it('shows loading text on submit button when loading', () => {
      renderForm({ isLoading: true });

      expect(screen.getByRole('button', { name: /saving/i })).toBeInTheDocument();
    });
  });

  describe('Initial Values', () => {
    it('populates form with initial values when provided', () => {
      const initialValues = {
        name: 'Pho Bo',
        description: 'Vietnamese beef noodle soup',
        price: 15.99,
        category: 'NOODLES' as const,
        image: 'https://example.com/pho.jpg',
        isAvailable: false,
      };

      renderForm({ initialValues });

      expect(screen.getByLabelText(/name/i)).toHaveValue('Pho Bo');
      expect(screen.getByLabelText(/description/i)).toHaveValue('Vietnamese beef noodle soup');
      expect(screen.getByLabelText(/price/i)).toHaveValue(15.99);
      expect(screen.getByLabelText(/category/i)).toHaveValue('NOODLES');
      expect(screen.getByLabelText(/image url/i)).toHaveValue('https://example.com/pho.jpg');
      expect(screen.getByLabelText(/availability/i)).not.toBeChecked();
    });
  });
});
