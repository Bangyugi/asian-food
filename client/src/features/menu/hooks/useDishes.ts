import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { dishesApi } from '../../../lib/api';
import { socket } from '../../../lib/socket';
import type { Dish, Category } from '../types';

export type CategoryFilter = Category | 'ALL';

export function useDishes(category: CategoryFilter = 'ALL') {
  const queryClient = useQueryClient();

  useEffect(() => {
    const handleMenuUpdate = () => {
      // Invalidate the 'dishes' query to trigger a refetch
      queryClient.invalidateQueries({ queryKey: ['dishes'] });
    };

    socket.on('menu:updated', handleMenuUpdate);

    return () => {
      socket.off('menu:updated', handleMenuUpdate);
    };
  }, [queryClient]);

  return useQuery<Dish[]>({
    queryKey: ['dishes', category],
    queryFn: () => dishesApi.getAll(category),
    placeholderData: (previousData) => previousData,
  });
}