import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '../../../lib/api';
import { socket } from '../../../lib/socket';
import type { CustomerOrder } from '../types';

interface OrderDetailsApiResponse {
  success: boolean;
  data: CustomerOrder;
}

export interface UseOrderDetailsResult {
  order: CustomerOrder | undefined;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  isActive: boolean;
}

export function useOrderDetails(orderId: string | null | undefined): UseOrderDetailsResult {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['order', 'details', orderId],
    queryFn: async (): Promise<CustomerOrder> => {
      const response = await ordersApi.getById(orderId!) as OrderDetailsApiResponse;
      return response.data;
    },
    enabled: !!orderId,
  });

  // Real-time updates for order details
  useEffect(() => {
    if (!orderId) return;

    const handleStatusUpdate = (updatedOrder: any) => {
      if (updatedOrder.id === orderId) {
        // Optimistically update the details cache
        queryClient.setQueryData(['order', 'details', orderId], (oldData: CustomerOrder | undefined) => {
          if (!oldData) return undefined;
          
          return {
            ...oldData,
            ...updatedOrder, // Merge updated fields (status, updatedAt, etc.)
          };
        });

        // Invalidate to ensure data consistency
        queryClient.invalidateQueries({ queryKey: ['order', 'details', orderId] });
      }
    };

    socket.on('order-status-updated', handleStatusUpdate);

    return () => {
      socket.off('order-status-updated', handleStatusUpdate);
    };
  }, [orderId, queryClient]);

  const order = query.data;
  const isActive = order?.status === 'PENDING' || order?.status === 'ACCEPTED';

  return {
    order,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    isActive,
  };
}