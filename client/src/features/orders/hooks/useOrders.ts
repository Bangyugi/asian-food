import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '../../../lib/api';
import { socket } from '../../../lib/socket';
import type { CustomerOrder } from '../types';

export interface UseOrdersResult {
  orders: CustomerOrder[] | undefined;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  } | undefined;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
}

export function useOrders(): UseOrdersResult {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['orders', 'customer'],
    queryFn: async () => {
      const response = await ordersApi.getUserOrders();
      return response;
    },
  });

  // Real-time updates for order status
  useEffect(() => {
    const handleStatusUpdate = (updatedOrder: any) => {
      // Optimistically update the list in cache
      queryClient.setQueryData(['orders', 'customer'], (oldData: any) => {
        if (!oldData || !oldData.data) return oldData;

        // Check if the updated order is in the current list
        const exists = oldData.data.some((o: any) => o.id === updatedOrder.id);
        if (!exists) return oldData;

        return {
          ...oldData,
          data: oldData.data.map((order: any) =>
            order.id === updatedOrder.id
              ? { ...order, status: updatedOrder.status, updatedAt: updatedOrder.updatedAt }
              : order
          ),
        };
      });
      
      // Invalidate to ensure consistency
      queryClient.invalidateQueries({ queryKey: ['orders', 'customer'] });
    };

    socket.on('order-status-updated', handleStatusUpdate);

    return () => {
      socket.off('order-status-updated', handleStatusUpdate);
    };
  }, [queryClient]);

  return {
    orders: query.data?.data,
    pagination: query.data?.pagination,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
  };
}