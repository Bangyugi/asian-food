import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { OrderHistory } from './OrderHistory';
import type { CustomerOrder } from '../types';

// Mock the useOrders hook
vi.mock('../hooks/useOrders', () => ({
  useOrders: vi.fn(),
}));

import { useOrders } from '../hooks/useOrders';
const mockUseOrders = vi.mocked(useOrders);

const mockOrders: CustomerOrder[] = [
  {
    id: 'order-123-abc',
    customerName: 'John Doe',
    customerPhone: '123-456-7890',
    deliveryAddress: '123 Main St',
    totalPrice: 45.99,
    status: 'COMPLETED',
    paymentMethod: 'COD',
    userId: 'user-1',
    createdAt: '2024-01-15T10:30:00Z',
    updatedAt: '2024-01-15T11:00:00Z',
    items: [
      {
        id: 'item-1',
        orderId: 'order-123-abc',
        dishId: 'dish-1',
        quantity: 2,
        price: 15.99,
        note: null,
        dish: {
          id: 'dish-1',
          name: 'Pad Thai',
          image: '/images/pad-thai.jpg',
        },
      },
    ],
  },
  {
    id: 'order-456-def',
    customerName: 'John Doe',
    customerPhone: '123-456-7890',
    deliveryAddress: '123 Main St',
    totalPrice: 29.99,
    status: 'PENDING',
    paymentMethod: 'COD',
    userId: 'user-1',
    createdAt: '2024-01-16T14:00:00Z',
    updatedAt: '2024-01-16T14:00:00Z',
    items: [],
  },
  {
    id: 'order-789-ghi',
    customerName: 'John Doe',
    customerPhone: '123-456-7890',
    deliveryAddress: '123 Main St',
    totalPrice: 55.00,
    status: 'CANCELLED',
    paymentMethod: 'COD',
    userId: 'user-1',
    createdAt: '2024-01-14T09:00:00Z',
    updatedAt: '2024-01-14T09:30:00Z',
    items: [],
  },
];

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>{children}</BrowserRouter>
    </QueryClientProvider>
  );
}

describe('OrderHistory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Loading State', () => {
    it('should display skeleton loaders while loading', () => {
      mockUseOrders.mockReturnValue({
        orders: undefined,
        pagination: undefined,
        isLoading: true,
        isError: false,
        error: null,
      });

      render(<OrderHistory />, { wrapper: createWrapper() });

      const skeletons = screen.getAllByTestId('order-skeleton');
      expect(skeletons.length).toBeGreaterThan(0);
    });
  });

  describe('Empty State', () => {
    it('should display empty state message when no orders exist', () => {
      mockUseOrders.mockReturnValue({
        orders: [],
        pagination: undefined,
        isLoading: false,
        isError: false,
        error: null,
      });

      render(<OrderHistory />, { wrapper: createWrapper() });

      expect(screen.getByText("You haven't placed any orders yet")).toBeInTheDocument();
    });

    it('should display Browse Menu button in empty state', () => {
      mockUseOrders.mockReturnValue({
        orders: [],
        pagination: undefined,
        isLoading: false,
        isError: false,
        error: null,
      });

      render(<OrderHistory />, { wrapper: createWrapper() });

      expect(screen.getByRole('link', { name: /browse menu/i })).toBeInTheDocument();
    });
  });

  describe('Order List Display', () => {
    it('should display order ID for each order', () => {
      mockUseOrders.mockReturnValue({
        orders: mockOrders,
        pagination: undefined,
        isLoading: false,
        isError: false,
        error: null,
      });

      render(<OrderHistory />, { wrapper: createWrapper() });

      expect(screen.getByText('#order-12')).toBeInTheDocument();
      expect(screen.getByText('#order-45')).toBeInTheDocument();
    });

    it('should display total price for each order', () => {
      mockUseOrders.mockReturnValue({
        orders: mockOrders,
        pagination: undefined,
        isLoading: false,
        isError: false,
        error: null,
      });

      render(<OrderHistory />, { wrapper: createWrapper() });

      expect(screen.getByText('$45.99')).toBeInTheDocument();
      expect(screen.getByText('$29.99')).toBeInTheDocument();
    });

    it('should display formatted date for each order', () => {
      mockUseOrders.mockReturnValue({
        orders: mockOrders,
        pagination: undefined,
        isLoading: false,
        isError: false,
        error: null,
      });

      render(<OrderHistory />, { wrapper: createWrapper() });

      // Should contain date strings for all orders
      const dateElements = screen.getAllByText(/jan/i);
      expect(dateElements.length).toBe(3);
    });
  });

  describe('Status Badges', () => {
    it('should display PENDING status with amber color', () => {
      mockUseOrders.mockReturnValue({
        orders: [mockOrders[1]], // PENDING order
        pagination: undefined,
        isLoading: false,
        isError: false,
        error: null,
      });

      render(<OrderHistory />, { wrapper: createWrapper() });

      const badge = screen.getByText('Pending');
      expect(badge).toBeInTheDocument();
      expect(badge).toHaveClass('bg-amber-100');
    });

    it('should display COMPLETED status with green color', () => {
      mockUseOrders.mockReturnValue({
        orders: [mockOrders[0]], // COMPLETED order
        pagination: undefined,
        isLoading: false,
        isError: false,
        error: null,
      });

      render(<OrderHistory />, { wrapper: createWrapper() });

      const badge = screen.getByText('Completed');
      expect(badge).toBeInTheDocument();
      expect(badge).toHaveClass('bg-green-100');
    });

    it('should display CANCELLED status with red color', () => {
      mockUseOrders.mockReturnValue({
        orders: [mockOrders[2]], // CANCELLED order
        pagination: undefined,
        isLoading: false,
        isError: false,
        error: null,
      });

      render(<OrderHistory />, { wrapper: createWrapper() });

      const badge = screen.getByText('Cancelled');
      expect(badge).toBeInTheDocument();
      expect(badge).toHaveClass('bg-red-100');
    });

    it('should display ACCEPTED status with blue color', () => {
      const acceptedOrder: CustomerOrder = {
        ...mockOrders[0],
        status: 'ACCEPTED',
      };
      mockUseOrders.mockReturnValue({
        orders: [acceptedOrder],
        pagination: undefined,
        isLoading: false,
        isError: false,
        error: null,
      });

      render(<OrderHistory />, { wrapper: createWrapper() });

      const badge = screen.getByText('Accepted');
      expect(badge).toBeInTheDocument();
      expect(badge).toHaveClass('bg-blue-100');
    });
  });

  describe('Styling', () => {
    it('should use rounded-3xl for card styling (24px radius)', () => {
      mockUseOrders.mockReturnValue({
        orders: mockOrders,
        pagination: undefined,
        isLoading: false,
        isError: false,
        error: null,
      });

      render(<OrderHistory />, { wrapper: createWrapper() });

      const orderCards = screen.getAllByTestId('order-card');
      orderCards.forEach(card => {
        expect(card).toHaveClass('rounded-3xl');
      });
    });
  });

  describe('Error State', () => {
    it('should display error message when fetch fails', () => {
      mockUseOrders.mockReturnValue({
        orders: undefined,
        pagination: undefined,
        isLoading: false,
        isError: true,
        error: new Error('Failed to fetch'),
      });

      render(<OrderHistory />, { wrapper: createWrapper() });

      expect(screen.getByText(/failed to load/i)).toBeInTheDocument();
    });
  });

  describe('Order Card Click', () => {
    it('should make order cards clickable with button role', () => {
      mockUseOrders.mockReturnValue({
        orders: mockOrders,
        pagination: undefined,
        isLoading: false,
        isError: false,
        error: null,
      });

      render(<OrderHistory />, { wrapper: createWrapper() });

      const orderCards = screen.getAllByTestId('order-card');
      orderCards.forEach(card => {
        expect(card).toHaveAttribute('role', 'button');
      });
    });

    it('should open modal when order card is clicked', async () => {
      const user = userEvent.setup();
      mockUseOrders.mockReturnValue({
        orders: mockOrders,
        pagination: undefined,
        isLoading: false,
        isError: false,
        error: null,
      });

      render(<OrderHistory />, { wrapper: createWrapper() });

      const firstCard = screen.getAllByTestId('order-card')[0];
      await user.click(firstCard);

      // Modal should be rendered (looking for dialog role)
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('should have close button in modal', async () => {
      const user = userEvent.setup();
      mockUseOrders.mockReturnValue({
        orders: mockOrders,
        pagination: undefined,
        isLoading: false,
        isError: false,
        error: null,
      });

      render(<OrderHistory />, { wrapper: createWrapper() });

      // Click to open
      const firstCard = screen.getAllByTestId('order-card')[0];
      await user.click(firstCard);

      expect(screen.getByRole('dialog')).toBeInTheDocument();

      // Close button should be accessible
      const closeButton = screen.getByRole('button', { name: /close/i });
      expect(closeButton).toBeInTheDocument();
    });
  });
});
