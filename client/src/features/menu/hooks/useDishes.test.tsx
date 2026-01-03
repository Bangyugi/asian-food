import { renderHook, waitFor } from '@testing-library/react';
import { useDishes } from './useDishes';
import { dishesApi } from '../../../lib/api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';

// Mock the API
vi.mock('../../../lib/api', () => ({
  dishesApi: {
    getAll: vi.fn(),
  },
}));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
    },
  },
});

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

describe('useDishes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls getAll with "ALL" by default', async () => {
    (dishesApi.getAll as any).mockResolvedValue([]);
    
    renderHook(() => useDishes(), { wrapper });

    await waitFor(() => {
      expect(dishesApi.getAll).toHaveBeenCalledWith('ALL');
    });
  });

  it('calls getAll with specific category', async () => {
    (dishesApi.getAll as any).mockResolvedValue([]);
    
    renderHook(() => useDishes('NOODLES'), { wrapper });

    await waitFor(() => {
      expect(dishesApi.getAll).toHaveBeenCalledWith('NOODLES');
    });
  });
});
