import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { OrderDetailsModal } from './OrderDetailsModal';
import type { CustomerOrder } from '../types';

// Mock useOrderDetails hook
vi.mock('../hooks/useOrderDetails', () => ({
  useOrderDetails: vi.fn(),
}));

import { useOrderDetails } from '../hooks/useOrderDetails';
const mockUseOrderDetails = vi.mocked(useOrderDetails);

const mockOrder: CustomerOrder = {
  id: 'order-12345678-abcd-efgh',
  customerName: 'John Doe',
  customerPhone: '123-456-7890',
  deliveryAddress: '123 Main St, Apt 4B, City 12345',
  totalPrice: 45.99,
  status: 'COMPLETED',
  paymentMethod: 'COD',
  userId: 'user-1',
  createdAt: '2024-01-15T10:30:00Z',
  updatedAt: '2024-01-15T11:00:00Z',
  items: [
    {
      id: 'item-1',
      orderId: 'order-12345678-abcd-efgh',
      dishId: 'dish-1',
      quantity: 2,
      price: 15.99,
      note: 'Extra spicy',
      dish: {
        id: 'dish-1',
        name: 'Pad Thai',
        image: '/images/pad-thai.jpg',
      },
    },
    {
      id: 'item-2',
      orderId: 'order-12345678-abcd-efgh',
      dishId: 'dish-2',
      quantity: 1,
      price: 14.01,
      note: null,
      dish: {
        id: 'dish-2',
        name: 'Spring Rolls',
        image: '/images/spring-rolls.jpg',
      },
    },
  ],
};

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

describe('OrderDetailsModal', () => {
  const mockOnClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('when closed', () => {
    it('should not render when isOpen is false', () => {
      mockUseOrderDetails.mockReturnValue({
        order: mockOrder,
        isLoading: false,
        isError: false,
        error: null,
        isActive: false,
      });

      render(
        <OrderDetailsModal isOpen={false} orderId="order-123" onClose={mockOnClose} />,
        { wrapper: createWrapper() }
      );

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  describe('when open with order data', () => {
    beforeEach(() => {
      mockUseOrderDetails.mockReturnValue({
        order: mockOrder,
        isLoading: false,
        isError: false,
        error: null,
        isActive: false,
      });
    });

    it('should render the modal dialog', async () => {
      render(
        <OrderDetailsModal isOpen={true} orderId="order-123" onClose={mockOnClose} />,
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });
    });

    it('should display full order ID', async () => {
      render(
        <OrderDetailsModal isOpen={true} orderId="order-123" onClose={mockOnClose} />,
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(screen.getByText(/order-12345678-abcd-efgh/i)).toBeInTheDocument();
      });
    });

    it('should display short order ID', async () => {
      render(
        <OrderDetailsModal isOpen={true} orderId="order-123" onClose={mockOnClose} />,
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(screen.getByText('#order-12')).toBeInTheDocument();
      });
    });

    it('should display order date and time', async () => {
      render(
        <OrderDetailsModal isOpen={true} orderId="order-123" onClose={mockOnClose} />,
        { wrapper: createWrapper() }
      );

      // Should show formatted date
      await waitFor(() => {
        expect(screen.getByText(/jan 15, 2024/i)).toBeInTheDocument();
      });
    });

    it('should display status badge', async () => {
      render(
        <OrderDetailsModal isOpen={true} orderId="order-123" onClose={mockOnClose} />,
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(screen.getByText('Completed')).toBeInTheDocument();
      });
    });

    it('should display delivery address', async () => {
      render(
        <OrderDetailsModal isOpen={true} orderId="order-123" onClose={mockOnClose} />,
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(screen.getByText(/123 Main St, Apt 4B, City 12345/)).toBeInTheDocument();
      });
    });

    it('should display total price', async () => {
      render(
        <OrderDetailsModal isOpen={true} orderId="order-123" onClose={mockOnClose} />,
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(screen.getByText('$45.99')).toBeInTheDocument();
      });
    });

    it('should display all order items', async () => {
      render(
        <OrderDetailsModal isOpen={true} orderId="order-123" onClose={mockOnClose} />,
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(screen.getByText('Pad Thai')).toBeInTheDocument();
        expect(screen.getByText('Spring Rolls')).toBeInTheDocument();
      });
    });

    it('should display quantity for each item', async () => {
      render(
        <OrderDetailsModal isOpen={true} orderId="order-123" onClose={mockOnClose} />,
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(screen.getByText('x2')).toBeInTheDocument();
        expect(screen.getByText('x1')).toBeInTheDocument();
      });
    });

    it('should display item notes when present', async () => {
      render(
        <OrderDetailsModal isOpen={true} orderId="order-123" onClose={mockOnClose} />,
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(screen.getByText('Extra spicy')).toBeInTheDocument();
      });
    });

    it('should display circular dish images', async () => {
      render(
        <OrderDetailsModal isOpen={true} orderId="order-123" onClose={mockOnClose} />,
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        const images = screen.getAllByRole('img');
        expect(images.length).toBeGreaterThanOrEqual(2);
        images.forEach((img) => {
          expect(img).toHaveClass('rounded-full');
        });
      });
    });

    it('should have rounded-3xl modal styling', async () => {
      render(
        <OrderDetailsModal isOpen={true} orderId="order-123" onClose={mockOnClose} />,
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        const dialog = screen.getByRole('dialog');
        // The Dialog.Panel with rounded-3xl is a descendant of the dialog
        const panel = dialog.querySelector('.rounded-3xl');
        expect(panel).toBeInTheDocument();
      });
    });

    it('should call onClose when close button is clicked', async () => {
      const user = userEvent.setup();

      render(
        <OrderDetailsModal isOpen={true} orderId="order-123" onClose={mockOnClose} />,
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /close/i })).toBeInTheDocument();
      });

      const closeButton = screen.getByRole('button', { name: /close/i });
      await user.click(closeButton);

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });
  });

  describe('loading state', () => {
    it('should display loading skeleton when loading', async () => {
      mockUseOrderDetails.mockReturnValue({
        order: undefined,
        isLoading: true,
        isError: false,
        error: null,
        isActive: false,
      });

      render(
        <OrderDetailsModal isOpen={true} orderId="order-123" onClose={mockOnClose} />,
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(screen.getByTestId('order-details-skeleton')).toBeInTheDocument();
      });
    });
  });

  describe('error state', () => {
    it('should display error message when fetch fails', async () => {
      mockUseOrderDetails.mockReturnValue({
        order: undefined,
        isLoading: false,
        isError: true,
        error: new Error('Access denied'),
        isActive: false,
      });

      render(
        <OrderDetailsModal isOpen={true} orderId="order-123" onClose={mockOnClose} />,
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(screen.getByText(/failed to load order/i)).toBeInTheDocument();
      });
    });
  });

  describe('active order status indicator', () => {
    it('should display status progress for PENDING orders', async () => {
      mockUseOrderDetails.mockReturnValue({
        order: { ...mockOrder, status: 'PENDING' },
        isLoading: false,
        isError: false,
        error: null,
        isActive: true,
      });

      render(
        <OrderDetailsModal isOpen={true} orderId="order-123" onClose={mockOnClose} />,
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(screen.getByTestId('status-progress')).toBeInTheDocument();
      });
    });

    it('should display status progress for ACCEPTED orders', async () => {
      mockUseOrderDetails.mockReturnValue({
        order: { ...mockOrder, status: 'ACCEPTED' },
        isLoading: false,
        isError: false,
        error: null,
        isActive: true,
      });

      render(
        <OrderDetailsModal isOpen={true} orderId="order-123" onClose={mockOnClose} />,
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(screen.getByTestId('status-progress')).toBeInTheDocument();
      });
    });

    it('should NOT display status progress for COMPLETED orders', async () => {
      mockUseOrderDetails.mockReturnValue({
        order: mockOrder, // COMPLETED status
        isLoading: false,
        isError: false,
        error: null,
        isActive: false,
      });

      render(
        <OrderDetailsModal isOpen={true} orderId="order-123" onClose={mockOnClose} />,
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(screen.queryByTestId('status-progress')).not.toBeInTheDocument();
      });
    });
  });
});
