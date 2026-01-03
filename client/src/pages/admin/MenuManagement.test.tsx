import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import MenuManagement from './MenuManagement';

// Mock the api module
vi.mock('../../lib/api', () => ({
  dishesApi: {
    getAll: vi.fn(),
  },
  adminDishesApi: {
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    toggleAvailability: vi.fn(),
  },
}));

// Mock the auth store
vi.mock('../../stores/authStore', () => ({
  useAuthStore: vi.fn(() => ({
    user: { id: '1', name: 'Admin User', role: 'ADMIN' },
    logout: vi.fn(),
  })),
}));

import { dishesApi, adminDishesApi } from '../../lib/api';

const mockDishes = [
  {
    id: '1',
    name: 'Pad Thai',
    description: 'Classic Thai noodles',
    price: '12.99',
    category: 'NOODLES',
    image: 'https://example.com/images/pad-thai.jpg',
    isAvailable: true,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
];

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
}

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('MenuManagement', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(dishesApi.getAll).mockResolvedValue(mockDishes);
  });

  it('renders page header with title', async () => {
    renderWithProviders(<MenuManagement />);
    expect(await screen.findByText('Menu Management')).toBeInTheDocument();
  });

  it('displays welcome message with user name', async () => {
    renderWithProviders(<MenuManagement />);
    expect(await screen.findByText(/welcome.*admin user/i)).toBeInTheDocument();
  });

  it('renders logout button', async () => {
    renderWithProviders(<MenuManagement />);
    expect(await screen.findByRole('button', { name: /logout/i })).toBeInTheDocument();
  });

  it('renders navigation tabs', async () => {
    renderWithProviders(<MenuManagement />);
    expect(await screen.findByRole('link', { name: /orders/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /menu/i })).toBeInTheDocument();
  });

  it('renders dish list', async () => {
    renderWithProviders(<MenuManagement />);
    expect(await screen.findByText('Pad Thai')).toBeInTheDocument();
  });

  it('renders Add New Dish button', async () => {
    renderWithProviders(<MenuManagement />);
    expect(await screen.findByRole('button', { name: /add new dish/i })).toBeInTheDocument();
  });

  it('has correct background color styling', async () => {
    const { container } = renderWithProviders(<MenuManagement />);
    await screen.findByText('Menu Management');
    const mainDiv = container.firstChild as HTMLElement;
    expect(mainDiv).toHaveClass('bg-[#FEF9EF]');
  });

  describe('Add Dish Modal', () => {
    it('opens Add Dish modal when Add New Dish button is clicked', async () => {
      const user = userEvent.setup();
      renderWithProviders(<MenuManagement />);

      await screen.findByText('Pad Thai');
      await user.click(screen.getByRole('button', { name: /add new dish/i }));

      const dialog = await screen.findByRole('dialog');
      expect(dialog).toBeInTheDocument();
      // Modal title is inside the dialog
      expect(dialog).toHaveTextContent('Add New Dish');
    });

    it('closes modal when Cancel is clicked', async () => {
      const user = userEvent.setup();
      renderWithProviders(<MenuManagement />);

      await screen.findByText('Pad Thai');
      await user.click(screen.getByRole('button', { name: /add new dish/i }));
      expect(await screen.findByRole('dialog')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /cancel/i }));

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
    });

    it('submits new dish and closes modal on success', async () => {
      const user = userEvent.setup();
      const newDish = {
        id: '2',
        name: 'New Dish',
        description: 'New Description',
        price: '15.99',
        category: 'RICE',
        image: 'https://example.com/dish.jpg',
        isAvailable: true,
        createdAt: '2024-01-02T00:00:00Z',
        updatedAt: '2024-01-02T00:00:00Z',
      };
      vi.mocked(adminDishesApi.create).mockResolvedValue(newDish);
      renderWithProviders(<MenuManagement />);

      await screen.findByText('Pad Thai');
      await user.click(screen.getByRole('button', { name: /add new dish/i }));
      expect(await screen.findByRole('dialog')).toBeInTheDocument();

      // Fill form
      await user.type(screen.getByLabelText(/name/i), 'New Dish');
      await user.type(screen.getByLabelText(/description/i), 'New Description');
      await user.clear(screen.getByLabelText(/price/i));
      await user.type(screen.getByLabelText(/price/i), '15.99');
      await user.selectOptions(screen.getByLabelText(/category/i), 'RICE');
      await user.type(screen.getByLabelText(/image url/i), 'https://example.com/dish.jpg');

      await user.click(screen.getByRole('button', { name: /save dish/i }));

      await waitFor(() => {
        expect(adminDishesApi.create).toHaveBeenCalledWith({
          name: 'New Dish',
          description: 'New Description',
          price: 15.99,
          category: 'RICE',
          image: 'https://example.com/dish.jpg',
          isAvailable: true,
        });
      });

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
    });
  });

  describe('Edit Dish Modal', () => {
    it('opens Edit Dish modal when Edit button is clicked', async () => {
      const user = userEvent.setup();
      renderWithProviders(<MenuManagement />);

      await screen.findByText('Pad Thai');
      await user.click(screen.getByRole('button', { name: /edit/i }));

      const dialog = await screen.findByRole('dialog');
      expect(dialog).toBeInTheDocument();
      expect(dialog).toHaveTextContent('Edit Dish: Pad Thai');
    });

    it('pre-fills form with dish data when editing', async () => {
      const user = userEvent.setup();
      renderWithProviders(<MenuManagement />);

      await screen.findByText('Pad Thai');
      await user.click(screen.getByRole('button', { name: /edit/i }));

      await screen.findByRole('dialog');

      expect(screen.getByLabelText(/name/i)).toHaveValue('Pad Thai');
      expect(screen.getByLabelText(/description/i)).toHaveValue('Classic Thai noodles');
      expect(screen.getByLabelText(/price/i)).toHaveValue(12.99);
    });

    it('closes modal when Cancel is clicked in edit mode', async () => {
      const user = userEvent.setup();
      renderWithProviders(<MenuManagement />);

      await screen.findByText('Pad Thai');
      await user.click(screen.getByRole('button', { name: /edit/i }));
      expect(await screen.findByRole('dialog')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /cancel/i }));

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
    });

    it('submits updated dish and closes modal on success', async () => {
      const user = userEvent.setup();
      const updatedDish = {
        ...mockDishes[0],
        name: 'Updated Pad Thai',
        price: '15.99',
      };
      vi.mocked(adminDishesApi.update).mockResolvedValue(updatedDish);
      renderWithProviders(<MenuManagement />);

      await screen.findByText('Pad Thai');
      await user.click(screen.getByRole('button', { name: /edit/i }));
      expect(await screen.findByRole('dialog')).toBeInTheDocument();

      // Update name
      const nameInput = screen.getByLabelText(/name/i);
      await user.clear(nameInput);
      await user.type(nameInput, 'Updated Pad Thai');

      // Update price
      const priceInput = screen.getByLabelText(/price/i);
      await user.clear(priceInput);
      await user.type(priceInput, '15.99');

      await user.click(screen.getByRole('button', { name: /save changes/i }));

      await waitFor(() => {
        expect(adminDishesApi.update).toHaveBeenCalledWith('1', {
          name: 'Updated Pad Thai',
          description: 'Classic Thai noodles',
          price: 15.99,
          category: 'NOODLES',
          image: 'https://example.com/images/pad-thai.jpg',
          isAvailable: true,
        });
      });

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
    });
  });

  describe('Delete Dish', () => {
    it('opens confirmation dialog when Delete button is clicked', async () => {
      const user = userEvent.setup();
      renderWithProviders(<MenuManagement />);

      await screen.findByText('Pad Thai');
      await user.click(screen.getByRole('button', { name: /delete/i }));

      const dialog = await screen.findByRole('dialog');
      expect(dialog).toBeInTheDocument();
      expect(dialog).toHaveTextContent('Delete Dish');
      expect(dialog).toHaveTextContent('Are you sure you want to delete Pad Thai?');
      expect(dialog).toHaveTextContent('This action cannot be undone.');
    });

    it('closes confirmation dialog when Cancel is clicked', async () => {
      const user = userEvent.setup();
      renderWithProviders(<MenuManagement />);

      await screen.findByText('Pad Thai');
      await user.click(screen.getByRole('button', { name: /delete/i }));
      expect(await screen.findByRole('dialog')).toBeInTheDocument();

      // Find the Cancel button inside the dialog
      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
    });

    it('calls delete API and closes dialog when Delete is confirmed', async () => {
      const user = userEvent.setup();
      vi.mocked(adminDishesApi.delete).mockResolvedValue({ message: 'Dish deleted successfully' });
      renderWithProviders(<MenuManagement />);

      await screen.findByText('Pad Thai');
      await user.click(screen.getByRole('button', { name: /delete/i }));

      const dialog = await screen.findByRole('dialog');
      // Find the Delete button inside the dialog
      const deleteButton = within(dialog).getByRole('button', { name: /delete/i });
      await user.click(deleteButton);

      await waitFor(() => {
        expect(adminDishesApi.delete).toHaveBeenCalledWith('1');
      });

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
    });

    it('does not delete dish when Cancel is clicked', async () => {
      const user = userEvent.setup();
      renderWithProviders(<MenuManagement />);

      await screen.findByText('Pad Thai');
      await user.click(screen.getByRole('button', { name: /delete/i }));
      expect(await screen.findByRole('dialog')).toBeInTheDocument();

      // Find the Cancel button inside the dialog
      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);

      expect(adminDishesApi.delete).not.toHaveBeenCalled();
    });

    it('shows error toast when delete fails', async () => {
      const user = userEvent.setup();
      vi.mocked(adminDishesApi.delete).mockRejectedValue(new Error('Network error'));
      renderWithProviders(<MenuManagement />);

      await screen.findByText('Pad Thai');
      await user.click(screen.getByRole('button', { name: /delete/i }));

      const dialog = await screen.findByRole('dialog');
      const deleteButton = within(dialog).getByRole('button', { name: /delete/i });
      await user.click(deleteButton);

      await waitFor(() => {
        const toasts = screen.getAllByText('Failed to delete dish. Please try again.');
        expect(toasts.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Toggle Availability', () => {
    it('calls toggleAvailability API when toggle is clicked', async () => {
      const user = userEvent.setup();
      vi.mocked(adminDishesApi.toggleAvailability).mockResolvedValue({ ...mockDishes[0], isAvailable: false });
      renderWithProviders(<MenuManagement />);

      await screen.findByText('Pad Thai');
      const toggle = screen.getByRole('switch', { name: /toggle availability/i });
      await user.click(toggle);

      await waitFor(() => {
        expect(adminDishesApi.toggleAvailability).toHaveBeenCalledWith('1', false);
      });
    });

    it('shows success toast when toggle succeeds', async () => {
      const user = userEvent.setup();
      vi.mocked(adminDishesApi.toggleAvailability).mockResolvedValue({ ...mockDishes[0], isAvailable: false });
      renderWithProviders(<MenuManagement />);

      await screen.findByText('Pad Thai');
      const toggle = screen.getByRole('switch', { name: /toggle availability/i });
      await user.click(toggle);

      await waitFor(() => {
        const toasts = screen.getAllByText('Availability updated');
        expect(toasts.length).toBeGreaterThan(0);
      });
    });

    it('shows error toast when toggle fails', async () => {
      const user = userEvent.setup();
      vi.mocked(adminDishesApi.toggleAvailability).mockRejectedValue(new Error('Network error'));
      renderWithProviders(<MenuManagement />);

      await screen.findByText('Pad Thai');
      const toggle = screen.getByRole('switch', { name: /toggle availability/i });
      await user.click(toggle);

      await waitFor(() => {
        const toasts = screen.getAllByText('Failed to update availability. Please try again.');
        expect(toasts.length).toBeGreaterThan(0);
      });
    });

    it('toggle stays at original state on error (non-optimistic update)', async () => {
      const user = userEvent.setup();
      vi.mocked(adminDishesApi.toggleAvailability).mockRejectedValue(new Error('Network error'));
      renderWithProviders(<MenuManagement />);

      await screen.findByText('Pad Thai');
      const toggle = screen.getByRole('switch', { name: /toggle availability/i });

      // Toggle is initially ON (available)
      expect(toggle).toHaveAttribute('aria-checked', 'true');

      await user.click(toggle);

      // After error, toggle should still be ON (stays at original state since no optimistic update)
      await waitFor(() => {
        const toasts = screen.getAllByText('Failed to update availability. Please try again.');
        expect(toasts.length).toBeGreaterThan(0);
      });
      expect(toggle).toHaveAttribute('aria-checked', 'true');
    });
  });
});
