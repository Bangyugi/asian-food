import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { CartDrawer } from './CartDrawer';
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

describe('CartDrawer', () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
    localStorage.clear();
    MotionGlobalConfig.skipAnimations = true;
  });

  it('renders drawer when open is true', () => {
    renderWithRouter(<CartDrawer isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('does not render drawer content when open is false', () => {
    renderWithRouter(<CartDrawer isOpen={false} onClose={vi.fn()} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('displays cart title', () => {
    renderWithRouter(<CartDrawer isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByText('Your Cart')).toBeInTheDocument();
  });

  it('shows empty cart message when no items', () => {
    renderWithRouter(<CartDrawer isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByText(/your cart is empty/i)).toBeInTheDocument();
  });

  it('displays cart items with name and price', () => {
    useCartStore.getState().addItem(mockDish);
    renderWithRouter(<CartDrawer isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByText('Pad Thai')).toBeInTheDocument();
    // Price appears in unit price, item subtotal, and cart subtotal
    expect(screen.getAllByText('$12.99').length).toBeGreaterThanOrEqual(1);
  });

  it('displays multiple cart items', () => {
    useCartStore.getState().addItem(mockDish);
    useCartStore.getState().addItem(mockDish2);
    renderWithRouter(<CartDrawer isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByText('Pad Thai')).toBeInTheDocument();
    expect(screen.getByText('Spring Rolls')).toBeInTheDocument();
  });

  it('displays subtotal for cart', () => {
    useCartStore.getState().addItem(mockDish);
    useCartStore.getState().addItem(mockDish2);
    renderWithRouter(<CartDrawer isOpen={true} onClose={vi.fn()} />);
    // 12.99 + 6.50 = 19.49
    expect(screen.getByText('$19.49')).toBeInTheDocument();
  });

  it('displays individual item subtotal based on quantity', () => {
    useCartStore.getState().addItem(mockDish);
    useCartStore.getState().addItem(mockDish); // quantity = 2
    renderWithRouter(<CartDrawer isOpen={true} onClose={vi.fn()} />);
    // 12.99 * 2 = 25.98 (appears in item subtotal and cart subtotal)
    expect(screen.getAllByText('$25.98').length).toBeGreaterThanOrEqual(1);
  });

  it('renders checkout button', () => {
    useCartStore.getState().addItem(mockDish);
    renderWithRouter(<CartDrawer isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByRole('button', { name: /checkout/i })).toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderWithRouter(<CartDrawer isOpen={true} onClose={onClose} />);

    const closeButton = screen.getByLabelText(/close cart/i);
    await user.click(closeButton);

    expect(onClose).toHaveBeenCalled();
  });

  it('has proper z-index for overlay', () => {
    renderWithRouter(<CartDrawer isOpen={true} onClose={vi.fn()} />);
    const dialog = screen.getByRole('dialog');
    // z-50 is applied to the Dialog component itself
    expect(dialog).toHaveClass('z-50');
  });

  it('has responsive drawer styles for mobile bottom sheet and desktop side panel', () => {
    renderWithRouter(<CartDrawer isOpen={true} onClose={vi.fn()} />);
    const dialog = screen.getByRole('dialog');
    // Find the DialogPanel by its classes
    const panel = dialog.querySelector('[class*="rounded-t-3xl"]');
    expect(panel).toBeInTheDocument();
    // Should have mobile bottom sheet classes
    expect(panel).toHaveClass('rounded-t-3xl');
    // Should have desktop side panel classes
    expect(panel).toHaveClass('md:rounded-l-3xl');
  });

  describe('item notes', () => {
    it('displays note input for each cart item', () => {
      useCartStore.getState().addItem(mockDish);
      renderWithRouter(<CartDrawer isOpen={true} onClose={vi.fn()} />);
      expect(screen.getByPlaceholderText('Add special instructions...')).toBeInTheDocument();
    });

    it('displays existing note in the input', () => {
      useCartStore.getState().addItem(mockDish);
      useCartStore.getState().updateNote(mockDish.id, 'extra spicy');
      renderWithRouter(<CartDrawer isOpen={true} onClose={vi.fn()} />);
      expect(screen.getByDisplayValue('extra spicy')).toBeInTheDocument();
    });

    it('updates note in store when input loses focus', async () => {
      const user = userEvent.setup();
      useCartStore.getState().addItem(mockDish);
      renderWithRouter(<CartDrawer isOpen={true} onClose={vi.fn()} />);

      const noteInput = screen.getByPlaceholderText('Add special instructions...');
      await user.clear(noteInput);
      await user.type(noteInput, 'no onions');
      await user.tab(); // blur

      expect(useCartStore.getState().items[0].note).toBe('no onions');
    });

    it('displays note input for each item when multiple items', () => {
      useCartStore.getState().addItem(mockDish);
      useCartStore.getState().addItem(mockDish2);
      renderWithRouter(<CartDrawer isOpen={true} onClose={vi.fn()} />);
      const noteInputs = screen.getAllByPlaceholderText('Add special instructions...');
      expect(noteInputs).toHaveLength(2);
    });
  });
});
