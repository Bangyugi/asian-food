import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useOrderDetails } from './useOrderDetails';
import { ordersApi } from '../../../lib/api';
import type { CustomerOrder } from '../types';

// Mock the orders API
vi.mock('../../../lib/api', () => ({
  ordersApi: {
    getById: vi.fn(),
  },
}));

const mockOrder: CustomerOrder = {
  id: 'order-123-abc',
  customerName: 'John Doe',
  customerPhone: '123-456-7890',
  deliveryAddress: '123 Main St, City',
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
      note: 'Extra spicy',
      dish: {
        id: 'dish-1',
        name: 'Pad Thai',
        image: '/images/pad-thai.jpg',
      },
    },
    {
      id: 'item-2',
      orderId: 'order-123-abc',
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

describe('useOrderDetails', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('when orderId is provided', () => {
    it('should fetch order details successfully', async () => {
      vi.mocked(ordersApi.getById).mockResolvedValue({ success: true, data: mockOrder });

      const { result } = renderHook(() => useOrderDetails('order-123-abc'), {
        wrapper: createWrapper(),
      });

      expect(result.current.isLoading).toBe(true);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.order).toEqual(mockOrder);
      expect(result.current.isError).toBe(false);
      expect(ordersApi.getById).toHaveBeenCalledWith('order-123-abc');
    });

    it('should return order items with dish details', async () => {
      vi.mocked(ordersApi.getById).mockResolvedValue({ success: true, data: mockOrder });

      const { result } = renderHook(() => useOrderDetails('order-123-abc'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.order?.items).toHaveLength(2);
      expect(result.current.order?.items[0].dish.name).toBe('Pad Thai');
      expect(result.current.order?.items[0].note).toBe('Extra spicy');
    });

    it('should handle API error gracefully', async () => {
      vi.mocked(ordersApi.getById).mockRejectedValue(new Error('Not found'));

      const { result } = renderHook(() => useOrderDetails('invalid-id'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isError).toBe(true);
      });

      expect(result.current.order).toBeUndefined();
      expect(result.current.error).toBeTruthy();
    });
  });

  describe('when orderId is null or undefined', () => {
    it('should not fetch when orderId is null', () => {
      const { result } = renderHook(() => useOrderDetails(null), {
        wrapper: createWrapper(),
      });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.order).toBeUndefined();
      expect(ordersApi.getById).not.toHaveBeenCalled();
    });

    it('should not fetch when orderId is undefined', () => {
      const { result } = renderHook(() => useOrderDetails(undefined), {
        wrapper: createWrapper(),
      });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.order).toBeUndefined();
      expect(ordersApi.getById).not.toHaveBeenCalled();
    });
  });

  describe('isActive helper', () => {
    it('should return true for PENDING status', async () => {
      const pendingOrder = { ...mockOrder, status: 'PENDING' as const };
      vi.mocked(ordersApi.getById).mockResolvedValue({ success: true, data: pendingOrder });

      const { result } = renderHook(() => useOrderDetails('order-123'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.isActive).toBe(true);
    });

    it('should return true for ACCEPTED status', async () => {
      const acceptedOrder = { ...mockOrder, status: 'ACCEPTED' as const };
      vi.mocked(ordersApi.getById).mockResolvedValue({ success: true, data: acceptedOrder });

      const { result } = renderHook(() => useOrderDetails('order-123'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.isActive).toBe(true);
    });

    it('should return false for COMPLETED status', async () => {
      vi.mocked(ordersApi.getById).mockResolvedValue({ success: true, data: mockOrder });

      const { result } = renderHook(() => useOrderDetails('order-123'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.isActive).toBe(false);
    });

    it('should return false for CANCELLED status', async () => {
      const cancelledOrder = { ...mockOrder, status: 'CANCELLED' as const };
      vi.mocked(ordersApi.getById).mockResolvedValue({ success: true, data: cancelledOrder });

      const { result } = renderHook(() => useOrderDetails('order-123'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.isActive).toBe(false);
    });
  });
});
