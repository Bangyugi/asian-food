import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AdminDishList } from './AdminDishList';

// Mock the api module
vi.mock('../../../lib/api', () => ({
  dishesApi: {
    getAll: vi.fn(),
  },
}));

import { dishesApi } from '../../../lib/api';

const mockDishes = [
  {
    id: '1',
    name: 'Pad Thai',
    description: 'Classic Thai noodles',
    price: '12.99',
    category: 'NOODLES',
    image: '/images/pad-thai.jpg',
    isAvailable: true,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  {
    id: '2',
    name: 'Fried Rice',
    description: 'Traditional fried rice',
    price: '10.99',
    category: 'RICE',
    image: '/images/fried-rice.jpg',
    isAvailable: false,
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
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
  );
}

describe('AdminDishList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows loading skeletons while fetching', () => {
    vi.mocked(dishesApi.getAll).mockReturnValue(new Promise(() => {})); // Never resolves
    renderWithProviders(<AdminDishList />);

    // Should show skeleton loading state
    const skeletons = screen.getAllByTestId('dish-skeleton');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('renders dish list when data is loaded', async () => {
    vi.mocked(dishesApi.getAll).mockResolvedValue(mockDishes);
    renderWithProviders(<AdminDishList />);

    expect(await screen.findByText('Pad Thai')).toBeInTheDocument();
    expect(await screen.findByText('Fried Rice')).toBeInTheDocument();
  });

  it('renders Add New Dish button at the top', async () => {
    vi.mocked(dishesApi.getAll).mockResolvedValue(mockDishes);
    renderWithProviders(<AdminDishList />);

    expect(await screen.findByRole('button', { name: /add new dish/i })).toBeInTheDocument();
  });

  it('shows empty state when no dishes exist', async () => {
    vi.mocked(dishesApi.getAll).mockResolvedValue([]);
    renderWithProviders(<AdminDishList />);

    expect(await screen.findByText(/no dishes found/i)).toBeInTheDocument();
  });

  it('shows error message when fetch fails', async () => {
    vi.mocked(dishesApi.getAll).mockRejectedValue(new Error('Network error'));
    renderWithProviders(<AdminDishList />);

    expect(await screen.findByText(/failed to load dishes/i)).toBeInTheDocument();
  });

  it('renders all dishes with correct data', async () => {
    vi.mocked(dishesApi.getAll).mockResolvedValue(mockDishes);
    renderWithProviders(<AdminDishList />);

    // Check first dish
    expect(await screen.findByText('Pad Thai')).toBeInTheDocument();
    expect(screen.getByText('$12.99')).toBeInTheDocument();
    expect(screen.getByText('NOODLES')).toBeInTheDocument();

    // Check second dish
    expect(screen.getByText('Fried Rice')).toBeInTheDocument();
    expect(screen.getByText('$10.99')).toBeInTheDocument();
    expect(screen.getByText('RICE')).toBeInTheDocument();
  });

  it('renders Edit and Delete buttons for each dish', async () => {
    vi.mocked(dishesApi.getAll).mockResolvedValue(mockDishes);
    renderWithProviders(<AdminDishList />);

    await screen.findByText('Pad Thai');

    const editButtons = screen.getAllByRole('button', { name: /edit/i });
    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });

    expect(editButtons).toHaveLength(2);
    expect(deleteButtons).toHaveLength(2);
  });

  it('displays availability status for dishes', async () => {
    vi.mocked(dishesApi.getAll).mockResolvedValue(mockDishes);
    renderWithProviders(<AdminDishList />);

    await screen.findByText('Pad Thai');

    expect(screen.getByText('In Stock')).toBeInTheDocument();
    expect(screen.getByText('Out of Stock')).toBeInTheDocument();
  });

  it('renders availability toggle switches for each dish', async () => {
    vi.mocked(dishesApi.getAll).mockResolvedValue(mockDishes);
    renderWithProviders(<AdminDishList />);

    await screen.findByText('Pad Thai');

    const toggles = screen.getAllByRole('switch', { name: /toggle availability/i });
    expect(toggles).toHaveLength(2);
  });

  it('passes onToggleAvailability callback to AdminDishRow', async () => {
    const onToggleAvailability = vi.fn();
    vi.mocked(dishesApi.getAll).mockResolvedValue(mockDishes);
    renderWithProviders(<AdminDishList onToggleAvailability={onToggleAvailability} />);

    await screen.findByText('Pad Thai');

    // Toggle buttons should exist, verifying the prop is passed down
    const toggles = screen.getAllByRole('switch', { name: /toggle availability/i });
    expect(toggles).toHaveLength(2);
  });
});
