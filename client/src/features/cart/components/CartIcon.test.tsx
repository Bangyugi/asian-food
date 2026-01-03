import { render, screen } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { CartIcon } from './CartIcon';
import { useCartStore } from '../store/cartStore';
import { MotionGlobalConfig } from 'framer-motion';

// Helper to wrap component with required providers
const renderWithProviders = (ui: React.ReactElement) => {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
};

const mockDish = {
  id: '1',
  name: 'Test Dish',
  description: 'A test dish',
  price: '10.00',
  category: 'NOODLES' as const,
  image: '/test.jpg',
  isAvailable: true,
  createdAt: '2025-12-22T00:00:00.000Z',
  updatedAt: '2025-12-22T00:00:00.000Z',
};

describe('CartIcon', () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
    localStorage.clear();
    MotionGlobalConfig.skipAnimations = true;
  });

  it('renders shopping cart icon', () => {
    renderWithProviders(<CartIcon />);
    expect(screen.getByTestId('cart-icon')).toBeInTheDocument();
  });

  it('does not show badge when cart is empty', () => {
    renderWithProviders(<CartIcon />);
    expect(screen.queryByTestId('cart-badge')).not.toBeInTheDocument();
  });

  it('shows badge with item count when cart has items', () => {
    useCartStore.getState().addItem(mockDish);
    renderWithProviders(<CartIcon />);
    expect(screen.getByTestId('cart-badge')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
  });

  it('updates badge when items are added', () => {
    useCartStore.getState().addItem(mockDish);
    useCartStore.getState().addItem(mockDish);
    renderWithProviders(<CartIcon />);
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('shows 9+ when cart has more than 9 items', () => {
    for (let i = 0; i < 10; i++) {
      useCartStore.getState().addItem(mockDish);
    }
    renderWithProviders(<CartIcon />);
    expect(screen.getByText('9+')).toBeInTheDocument();
  });
});
