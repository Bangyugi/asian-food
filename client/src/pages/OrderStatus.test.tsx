import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import OrderStatus from './OrderStatus';

// Mock framer-motion
vi.mock('framer-motion', async () => {
  const actual = await vi.importActual('framer-motion');
  return {
    ...actual,
    motion: {
      div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
      h1: ({ children, ...props }: any) => <h1 {...props}>{children}</h1>,
      p: ({ children, ...props }: any) => <p {...props}>{children}</p>,
      button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
    },
    AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  };
});

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

// Mock ordersApi
vi.mock('../lib/api', () => ({
  ordersApi: {
    getById: vi.fn(),
  },
}));

import { ordersApi } from '../lib/api';

const mockOrderPending = {
  success: true,
  data: {
    id: 'order-123',
    customerName: 'John Doe',
    customerPhone: '+1234567890',
    deliveryAddress: '123 Main St',
    totalPrice: '25.99',
    status: 'PENDING',
    paymentMethod: 'COD',
    userId: null,
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    items: [
      {
        id: 'item-1',
        orderId: 'order-123',
        dishId: 'dish-1',
        quantity: 2,
        price: '12.99',
        note: null,
        dish: {
          id: 'dish-1',
          name: 'Pho Bo',
          image: '/images/pho-bo.jpg',
        },
      },
    ],
  },
};

const mockOrderAccepted = {
  ...mockOrderPending,
  data: {
    ...mockOrderPending.data,
    status: 'ACCEPTED',
  },
};

const mockOrderCompleted = {
  ...mockOrderPending,
  data: {
    ...mockOrderPending.data,
    status: 'COMPLETED',
  },
};

const mockOrderCancelled = {
  ...mockOrderPending,
  data: {
    ...mockOrderPending.data,
    status: 'CANCELLED',
  },
};

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

const renderWithRouter = (orderId: string) => {
  const queryClient = createQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/order-status/${orderId}`]}>
        <Routes>
          <Route path="/order-status/:orderId" element={<OrderStatus />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
};

describe('OrderStatus Page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('loading state', () => {
    it('shows loading state while fetching', () => {
      vi.mocked(ordersApi.getById).mockImplementation(
        () => new Promise(() => {})
      );
      renderWithRouter('order-123');
      expect(screen.getByText(/loading/i)).toBeInTheDocument();
    });
  });

  describe('error state', () => {
    it('shows error message when order not found', async () => {
      vi.mocked(ordersApi.getById).mockRejectedValue(new Error('Not found'));
      renderWithRouter('order-123');
      await waitFor(() => {
        expect(screen.getByText(/error/i)).toBeInTheDocument();
      });
    });
  });

  describe('PENDING status', () => {
    it('renders PENDING status badge with orange color', async () => {
      vi.mocked(ordersApi.getById).mockResolvedValue(mockOrderPending);
      renderWithRouter('order-123');

      await waitFor(() => {
        expect(screen.getByText(/pending/i)).toBeInTheDocument();
      });

      const statusBadge = screen.getByTestId('status-badge');
      expect(statusBadge).toHaveClass('bg-[#F59E0B]');
    });
  });

  describe('ACCEPTED status', () => {
    it('renders ACCEPTED status badge with blue color', async () => {
      vi.mocked(ordersApi.getById).mockResolvedValue(mockOrderAccepted);
      renderWithRouter('order-123');

      await waitFor(() => {
        expect(screen.getByText(/accepted/i)).toBeInTheDocument();
      });

      const statusBadge = screen.getByTestId('status-badge');
      expect(statusBadge).toHaveClass('bg-[#3B82F6]');
    });
  });

  describe('COMPLETED status', () => {
    it('renders COMPLETED status badge with green color', async () => {
      vi.mocked(ordersApi.getById).mockResolvedValue(mockOrderCompleted);
      renderWithRouter('order-123');

      await waitFor(() => {
        expect(screen.getByTestId('status-badge')).toBeInTheDocument();
      });

      const statusBadge = screen.getByTestId('status-badge');
      expect(statusBadge).toHaveClass('bg-[#10B981]');
      expect(statusBadge).toHaveTextContent(/completed/i);
    });
  });

  describe('CANCELLED status', () => {
    it('renders CANCELLED status badge with grey color', async () => {
      vi.mocked(ordersApi.getById).mockResolvedValue(mockOrderCancelled);
      renderWithRouter('order-123');

      await waitFor(() => {
        expect(screen.getByTestId('status-badge')).toBeInTheDocument();
      });

      const statusBadge = screen.getByTestId('status-badge');
      expect(statusBadge).toHaveClass('bg-gray-500');
      expect(statusBadge).toHaveTextContent(/cancelled/i);
    });

    it('displays cancelled message', async () => {
      vi.mocked(ordersApi.getById).mockResolvedValue(mockOrderCancelled);
      renderWithRouter('order-123');

      await waitFor(() => {
        expect(screen.getByText(/this order has been cancelled/i)).toBeInTheDocument();
      });
    });
  });

  describe('order details', () => {
    it('displays order ID', async () => {
      vi.mocked(ordersApi.getById).mockResolvedValue(mockOrderPending);
      renderWithRouter('order-123');

      await waitFor(() => {
        expect(screen.getByText(/order-123/i)).toBeInTheDocument();
      });
    });

    it('displays order items', async () => {
      vi.mocked(ordersApi.getById).mockResolvedValue(mockOrderPending);
      renderWithRouter('order-123');

      await waitFor(() => {
        expect(screen.getByText(/pho bo/i)).toBeInTheDocument();
      });
    });

    it('displays total price', async () => {
      vi.mocked(ordersApi.getById).mockResolvedValue(mockOrderPending);
      renderWithRouter('order-123');

      await waitFor(() => {
        expect(screen.getByText(/25.99/)).toBeInTheDocument();
      });
    });
  });

  describe('navigation', () => {
    it('renders Return to Menu button', async () => {
      vi.mocked(ordersApi.getById).mockResolvedValue(mockOrderPending);
      renderWithRouter('order-123');

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /return to menu/i })).toBeInTheDocument();
      });
    });

    it('navigates to home when Return to Menu is clicked', async () => {
      vi.mocked(ordersApi.getById).mockResolvedValue(mockOrderPending);
      const user = userEvent.setup();
      renderWithRouter('order-123');

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /return to menu/i })).toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: /return to menu/i }));
      expect(mockNavigate).toHaveBeenCalledWith('/');
    });
  });

  describe('polling', () => {
    it('fetches order data on mount', async () => {
      vi.mocked(ordersApi.getById).mockResolvedValue(mockOrderPending);
      renderWithRouter('order-123');

      await waitFor(() => {
        expect(ordersApi.getById).toHaveBeenCalledWith('order-123');
      });
    });
  });

  describe('last updated indicator', () => {
    it('shows last updated timestamp', async () => {
      vi.mocked(ordersApi.getById).mockResolvedValue(mockOrderPending);
      renderWithRouter('order-123');

      await waitFor(() => {
        expect(screen.getByText(/last updated/i)).toBeInTheDocument();
      });
    });
  });
});
