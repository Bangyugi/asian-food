import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AdminDashboard from './Dashboard';

// Mock the auth store
vi.mock('../../stores/authStore', () => ({
  useAuthStore: vi.fn(() => ({
    user: { id: '1', name: 'Admin User', email: 'admin@example.com', role: 'ADMIN' },
    logout: vi.fn(),
  })),
}));

// Mock the admin orders API
const mockAdminOrders = vi.fn();
const mockUpdateOrderStatus = vi.fn();
vi.mock('../../lib/api', () => ({
  adminOrdersApi: {
    getActiveOrders: () => mockAdminOrders(),
    updateOrderStatus: (orderId: string, status: string) => mockUpdateOrderStatus(orderId, status),
  },
}));

// Mock the NotificationManager to avoid testing react-hot-toast
vi.mock('../../features/admin/components/NotificationManager', () => ({
  NotificationManager: () => <div data-testid="notification-manager" />,
}));

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

const renderWithProviders = (component: React.ReactNode) => {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>{component}</BrowserRouter>
    </QueryClientProvider>
  );
};

describe('AdminDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the dashboard header with title', async () => {
    mockAdminOrders.mockResolvedValue({ success: true, data: [] });
    renderWithProviders(<AdminDashboard />);

    expect(screen.getByText('Admin Dashboard')).toBeInTheDocument();
  });

  it('renders the Order Queue section title', async () => {
    mockAdminOrders.mockResolvedValue({ success: true, data: [] });
    renderWithProviders(<AdminDashboard />);

    expect(screen.getByText('Order Queue')).toBeInTheDocument();
  });

  it('displays empty state when no orders exist', async () => {
    mockAdminOrders.mockResolvedValue({ success: true, data: [] });
    renderWithProviders(<AdminDashboard />);

    expect(await screen.findByText(/Kitchen is all caught up!/i)).toBeInTheDocument();
  });

  it('displays order list when orders exist', async () => {
    mockAdminOrders.mockResolvedValue({
      success: true,
      data: [
        {
          id: '550e8400-e29b-41d4-a716-446655440000',
          customerName: 'John Doe',
          customerPhone: '+1234567890',
          deliveryAddress: '123 Main St',
          totalPrice: 25.99,
          status: 'PENDING',
          paymentMethod: 'COD',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          items: [],
        },
      ],
    });
    renderWithProviders(<AdminDashboard />);

    expect(await screen.findByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('$25.99')).toBeInTheDocument();
  });

  it('displays status badge for pending orders', async () => {
    mockAdminOrders.mockResolvedValue({
      success: true,
      data: [
        {
          id: '550e8400-e29b-41d4-a716-446655440000',
          customerName: 'John Doe',
          customerPhone: '+1234567890',
          deliveryAddress: '123 Main St',
          totalPrice: 25.99,
          status: 'PENDING',
          paymentMethod: 'COD',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          items: [],
        },
      ],
    });
    renderWithProviders(<AdminDashboard />);

    expect(await screen.findByText('Pending')).toBeInTheDocument();
  });

  it('displays status badge for accepted orders', async () => {
    mockAdminOrders.mockResolvedValue({
      success: true,
      data: [
        {
          id: '550e8400-e29b-41d4-a716-446655440001',
          customerName: 'Jane Smith',
          customerPhone: '+0987654321',
          deliveryAddress: '456 Oak Ave',
          totalPrice: 18.50,
          status: 'ACCEPTED',
          paymentMethod: 'COD',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          items: [],
        },
      ],
    });
    renderWithProviders(<AdminDashboard />);

    expect(await screen.findByText('Accepted')).toBeInTheDocument();
  });

  it('displays shortened order ID', async () => {
    mockAdminOrders.mockResolvedValue({
      success: true,
      data: [
        {
          id: '550e8400-e29b-41d4-a716-446655440000',
          customerName: 'John Doe',
          customerPhone: '+1234567890',
          deliveryAddress: '123 Main St',
          totalPrice: 25.99,
          status: 'PENDING',
          paymentMethod: 'COD',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          items: [],
        },
      ],
    });
    renderWithProviders(<AdminDashboard />);

    // Should display shortened ID (first 8 chars)
    expect(await screen.findByText('#550e8400')).toBeInTheDocument();
  });

  it('displays logout button', async () => {
    mockAdminOrders.mockResolvedValue({ success: true, data: [] });
    renderWithProviders(<AdminDashboard />);

    expect(screen.getByRole('button', { name: /logout/i })).toBeInTheDocument();
  });

  describe('Accordion Expansion', () => {
    const mockOrderWithItems = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      customerName: 'John Doe',
      customerPhone: '+1234567890',
      deliveryAddress: '123 Main St, Apt 4B',
      totalPrice: 25.99,
      status: 'PENDING',
      paymentMethod: 'COD',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: [
        {
          id: 'item-1',
          orderId: '550e8400-e29b-41d4-a716-446655440000',
          dishId: 'dish-1',
          quantity: 2,
          price: 12.99,
          note: 'Extra spicy',
          dish: {
            id: 'dish-1',
            name: 'Pho Bo',
            image: '/images/pho-bo.jpg',
          },
        },
      ],
    };

    it('expands order row when clicked', async () => {
      mockAdminOrders.mockResolvedValue({ success: true, data: [mockOrderWithItems] });
      renderWithProviders(<AdminDashboard />);

      // Wait for order to load
      await screen.findByText('John Doe');

      // Click on the order row to expand
      const orderRow = screen.getByRole('button', { name: /john doe/i });
      fireEvent.click(orderRow);

      // Should show expanded content
      expect(await screen.findByText('Order Items')).toBeInTheDocument();
      expect(screen.getByText('Delivery Details')).toBeInTheDocument();
    });

    it('displays order items in expanded panel', async () => {
      mockAdminOrders.mockResolvedValue({ success: true, data: [mockOrderWithItems] });
      renderWithProviders(<AdminDashboard />);

      await screen.findByText('John Doe');
      const orderRow = screen.getByRole('button', { name: /john doe/i });
      fireEvent.click(orderRow);

      // Should show item details
      expect(await screen.findByText('Pho Bo')).toBeInTheDocument();
      expect(screen.getByText('x2')).toBeInTheDocument();
      expect(screen.getByText('Note: Extra spicy')).toBeInTheDocument();
    });

    it('displays delivery address in expanded panel', async () => {
      mockAdminOrders.mockResolvedValue({ success: true, data: [mockOrderWithItems] });
      renderWithProviders(<AdminDashboard />);

      await screen.findByText('John Doe');
      const orderRow = screen.getByRole('button', { name: /john doe/i });
      fireEvent.click(orderRow);

      // Should show delivery address
      expect(await screen.findByText('123 Main St, Apt 4B')).toBeInTheDocument();
    });

    it('collapses order row when clicked again', async () => {
      mockAdminOrders.mockResolvedValue({ success: true, data: [mockOrderWithItems] });
      renderWithProviders(<AdminDashboard />);

      await screen.findByText('John Doe');
      const orderRow = screen.getByRole('button', { name: /john doe/i });

      // Expand
      fireEvent.click(orderRow);
      expect(await screen.findByText('Order Items')).toBeInTheDocument();

      // Collapse
      fireEvent.click(orderRow);
      await waitFor(() => {
        expect(screen.queryByText('Order Items')).not.toBeInTheDocument();
      });
    });
  });

  describe('Status Action Buttons', () => {
    const mockPendingOrder = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      customerName: 'John Doe',
      customerPhone: '+1234567890',
      deliveryAddress: '123 Main St',
      totalPrice: 25.99,
      status: 'PENDING',
      paymentMethod: 'COD',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: [
        {
          id: 'item-1',
          orderId: '550e8400-e29b-41d4-a716-446655440000',
          dishId: 'dish-1',
          quantity: 1,
          price: 12.99,
          note: null,
          dish: { id: 'dish-1', name: 'Pho Bo', image: '/images/pho.jpg' },
        },
      ],
    };

    const mockAcceptedOrder = {
      ...mockPendingOrder,
      id: '550e8400-e29b-41d4-a716-446655440001',
      status: 'ACCEPTED',
    };

    it('shows Accept button for PENDING orders', async () => {
      mockAdminOrders.mockResolvedValue({ success: true, data: [mockPendingOrder] });
      renderWithProviders(<AdminDashboard />);

      await screen.findByText('John Doe');
      const orderRow = screen.getByRole('button', { name: /john doe/i });
      fireEvent.click(orderRow);

      expect(await screen.findByRole('button', { name: /accept/i })).toBeInTheDocument();
    });

    it('shows Complete button for ACCEPTED orders', async () => {
      mockAdminOrders.mockResolvedValue({ success: true, data: [mockAcceptedOrder] });
      renderWithProviders(<AdminDashboard />);

      await screen.findByText('John Doe');
      const orderRow = screen.getByRole('button', { name: /john doe/i });
      fireEvent.click(orderRow);

      expect(await screen.findByRole('button', { name: /complete/i })).toBeInTheDocument();
    });

    it('shows Cancel button for PENDING orders', async () => {
      mockAdminOrders.mockResolvedValue({ success: true, data: [mockPendingOrder] });
      renderWithProviders(<AdminDashboard />);

      await screen.findByText('John Doe');
      const orderRow = screen.getByRole('button', { name: /john doe/i });
      fireEvent.click(orderRow);

      expect(await screen.findByRole('button', { name: /cancel/i })).toBeInTheDocument();
    });

    it('calls updateOrderStatus when Accept button is clicked', async () => {
      mockAdminOrders.mockResolvedValue({ success: true, data: [mockPendingOrder] });
      mockUpdateOrderStatus.mockResolvedValue({ success: true, data: { ...mockPendingOrder, status: 'ACCEPTED' } });
      renderWithProviders(<AdminDashboard />);

      await screen.findByText('John Doe');
      const orderRow = screen.getByRole('button', { name: /john doe/i });
      fireEvent.click(orderRow);

      const acceptButton = await screen.findByRole('button', { name: /accept/i });
      fireEvent.click(acceptButton);

      await waitFor(() => {
        expect(mockUpdateOrderStatus).toHaveBeenCalledWith(
          '550e8400-e29b-41d4-a716-446655440000',
          'ACCEPTED'
        );
      });
    });

    it('calls updateOrderStatus when Complete button is clicked', async () => {
      mockAdminOrders.mockResolvedValue({ success: true, data: [mockAcceptedOrder] });
      mockUpdateOrderStatus.mockResolvedValue({ success: true, data: { ...mockAcceptedOrder, status: 'COMPLETED' } });
      renderWithProviders(<AdminDashboard />);

      await screen.findByText('John Doe');
      const orderRow = screen.getByRole('button', { name: /john doe/i });
      fireEvent.click(orderRow);

      const completeButton = await screen.findByRole('button', { name: /complete/i });
      fireEvent.click(completeButton);

      await waitFor(() => {
        expect(mockUpdateOrderStatus).toHaveBeenCalledWith(
          '550e8400-e29b-41d4-a716-446655440001',
          'COMPLETED'
        );
      });
    });

    it('calls updateOrderStatus when Cancel button is clicked', async () => {
      mockAdminOrders.mockResolvedValue({ success: true, data: [mockPendingOrder] });
      mockUpdateOrderStatus.mockResolvedValue({ success: true, data: { ...mockPendingOrder, status: 'CANCELLED' } });
      renderWithProviders(<AdminDashboard />);

      await screen.findByText('John Doe');
      const orderRow = screen.getByRole('button', { name: /john doe/i });
      fireEvent.click(orderRow);

      const cancelButton = await screen.findByRole('button', { name: /cancel/i });
      fireEvent.click(cancelButton);

      await waitFor(() => {
        expect(mockUpdateOrderStatus).toHaveBeenCalledWith(
          '550e8400-e29b-41d4-a716-446655440000',
          'CANCELLED'
        );
      });
    });
  });
});
