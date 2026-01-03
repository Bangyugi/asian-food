import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { CartBar } from './CartBar';
import { useCartStore } from '../store/cartStore';
import { MotionGlobalConfig } from 'framer-motion';

// Mock useNavigate for CheckoutOverlay
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => vi.fn(),
  };
});

const renderWithRouter = (ui: React.ReactElement) => {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
};

const mockDish = {
  id: '1',
  name: 'Pad Thai',
  description: 'Thai stir-fried noodles',
  price: '12.99',
  category: 'NOODLES' as const,
  image: '/pad-thai.jpg',
  isAvailable: true,
  createdAt: '2025-12-22T00:00:00.000Z',
  updatedAt: '2025-12-22T00:00:00.000Z',
};

const mockDish2 = {
  id: '2',
  name: 'Spring Rolls',
  description: 'Crispy spring rolls',
  price: '6.50',
  category: 'APPETIZERS' as const,
  image: '/spring-rolls.jpg',
  isAvailable: true,
  createdAt: '2025-12-22T00:00:00.000Z',
  updatedAt: '2025-12-22T00:00:00.000Z',
};

describe('CartBar', () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
    localStorage.clear();
    MotionGlobalConfig.skipAnimations = true;
  });

  it('does not render when cart is empty', () => {
    renderWithRouter(<CartBar />);
    expect(screen.queryByTestId('cart-bar')).not.toBeInTheDocument();
  });

  it('renders when cart has items', () => {
    useCartStore.getState().addItem(mockDish);
    renderWithRouter(<CartBar />);
    expect(screen.getByTestId('cart-bar')).toBeInTheDocument();
  });

  it('displays item count', () => {
    useCartStore.getState().addItem(mockDish);
    useCartStore.getState().addItem(mockDish2);
    renderWithRouter(<CartBar />);
    expect(screen.getByText('2 items')).toBeInTheDocument();
  });

  it('displays singular "item" when count is 1', () => {
    useCartStore.getState().addItem(mockDish);
    renderWithRouter(<CartBar />);
    expect(screen.getByText('1 item')).toBeInTheDocument();
  });

  it('displays subtotal', () => {
    useCartStore.getState().addItem(mockDish);
    useCartStore.getState().addItem(mockDish2);
    renderWithRouter(<CartBar />);
    // 12.99 + 6.50 = 19.49
    expect(screen.getByText('$19.49')).toBeInTheDocument();
  });

  it('has sticky positioning', () => {
    useCartStore.getState().addItem(mockDish);
    renderWithRouter(<CartBar />);
    const cartBar = screen.getByTestId('cart-bar');
    expect(cartBar).toHaveClass('fixed');
    expect(cartBar).toHaveClass('bottom-0');
  });

  it('has high z-index', () => {
    useCartStore.getState().addItem(mockDish);
    renderWithRouter(<CartBar />);
    const cartBar = screen.getByTestId('cart-bar');
    expect(cartBar).toHaveClass('z-50');
  });

  it('opens cart drawer when clicked', async () => {
    const user = userEvent.setup();
    useCartStore.getState().addItem(mockDish);
    renderWithRouter(<CartBar />);

    await user.click(screen.getByTestId('cart-bar'));

    // Drawer should now be visible
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('has rounded top corners', () => {
    useCartStore.getState().addItem(mockDish);
    renderWithRouter(<CartBar />);
    const cartBar = screen.getByTestId('cart-bar');
    expect(cartBar).toHaveClass('rounded-t-3xl');
  });
});
