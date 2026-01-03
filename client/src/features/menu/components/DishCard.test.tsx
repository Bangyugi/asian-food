import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DishCard } from './DishCard';
import { useCartStore } from '../../cart/store/cartStore';
import type { Dish } from '../types';
import { MotionGlobalConfig } from 'framer-motion';

const mockDish: Dish = {
  id: '1',
  name: 'Pho Bo',
  description: 'Traditional Vietnamese beef noodle soup',
  price: '12.99',
  category: 'NOODLES',
  image: '/images/pho-bo.jpg',
  isAvailable: true,
  createdAt: '2025-12-22T00:00:00.000Z',
  updatedAt: '2025-12-22T00:00:00.000Z',
};

const unavailableDish: Dish = {
  ...mockDish,
  id: '2',
  name: 'Ramen',
  isAvailable: false,
};

describe('DishCard', () => {
  beforeEach(() => {
    // Reset cart store before each test
    useCartStore.getState().clearCart();
    localStorage.clear();
    // Skip animations in tests for performance
    MotionGlobalConfig.skipAnimations = true;
  });

  it('renders dish name correctly', () => {
    render(<DishCard dish={mockDish} />);
    expect(screen.getByText('Pho Bo')).toBeInTheDocument();
  });

  it('renders dish price correctly formatted', () => {
    render(<DishCard dish={mockDish} />);
    expect(screen.getByText('$12.99')).toBeInTheDocument();
  });

  it('renders dish image with correct alt text', () => {
    render(<DishCard dish={mockDish} />);
    const image = screen.getByAltText('Pho Bo');
    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute('src', '/images/pho-bo.jpg');
  });

  it('applies rounded-[24px] class for Clean & Airy aesthetic', () => {
    const { container } = render(<DishCard dish={mockDish} />);
    const card = container.firstChild;
    expect(card).toHaveClass('rounded-[24px]');
  });

  it('applies white background', () => {
    const { container } = render(<DishCard dish={mockDish} />);
    const card = container.firstChild;
    expect(card).toHaveClass('bg-white');
  });

  // Out of Stock tests
  describe('Out of Stock state', () => {
    it('applies opacity-60 when dish is unavailable', () => {
      const { container } = render(<DishCard dish={unavailableDish} />);
      const card = container.firstChild;
      expect(card).toHaveClass('opacity-60');
    });

    it('displays "Out of Stock" badge when dish is unavailable', () => {
      render(<DishCard dish={unavailableDish} />);
      expect(screen.getByText('Out of Stock')).toBeInTheDocument();
    });

    it('does not show Out of Stock badge when dish is available', () => {
      render(<DishCard dish={mockDish} />);
      expect(screen.queryByText('Out of Stock')).not.toBeInTheDocument();
    });

    it('does not call onClick when dish is unavailable', () => {
      const onClick = vi.fn();
      const { container } = render(<DishCard dish={unavailableDish} onClick={onClick} />);
      const card = container.firstChild as HTMLElement;
      fireEvent.click(card);
      expect(onClick).not.toHaveBeenCalled();
    });

    it('has cursor-not-allowed when unavailable', () => {
      const { container } = render(<DishCard dish={unavailableDish} />);
      const card = container.firstChild;
      expect(card).toHaveClass('cursor-not-allowed');
    });
  });

  // Click interaction tests
  describe('Click interactions', () => {
    it('calls onClick when card is clicked and dish is available', () => {
      const onClick = vi.fn();
      const { container } = render(<DishCard dish={mockDish} onClick={onClick} />);
      const card = container.firstChild as HTMLElement;
      fireEvent.click(card);
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('has cursor-pointer when available and onClick provided', () => {
      const onClick = vi.fn();
      const { container } = render(<DishCard dish={mockDish} onClick={onClick} />);
      const card = container.firstChild;
      expect(card).toHaveClass('cursor-pointer');
    });
  });

  // Add to Cart button tests
  describe('Add to Cart button', () => {
    it('renders Add button when dish is available', () => {
      render(<DishCard dish={mockDish} />);
      expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
    });

    it('does not render Add button when dish is unavailable', () => {
      render(<DishCard dish={unavailableDish} />);
      expect(screen.queryByRole('button', { name: 'Add' })).not.toBeInTheDocument();
    });

    it('calls addItem when Add button is clicked', () => {
      render(<DishCard dish={mockDish} />);
      const addButton = screen.getByRole('button', { name: 'Add' });

      fireEvent.click(addButton);

      const { items } = useCartStore.getState();
      expect(items).toHaveLength(1);
      expect(items[0].dishId).toBe('1');
      expect(items[0].quantity).toBe(1);
    });

    it('increments quantity when Add button is clicked multiple times', () => {
      render(<DishCard dish={mockDish} />);
      const addButton = screen.getByRole('button', { name: 'Add' });

      fireEvent.click(addButton);
      fireEvent.click(addButton);

      const { items } = useCartStore.getState();
      expect(items).toHaveLength(1);
      expect(items[0].quantity).toBe(2);
    });

    it('does not trigger card onClick when Add button is clicked', () => {
      const onClick = vi.fn();
      render(<DishCard dish={mockDish} onClick={onClick} />);
      const addButton = screen.getByRole('button', { name: 'Add' });

      fireEvent.click(addButton);

      expect(onClick).not.toHaveBeenCalled();
    });
  });

  // Animation tests
  describe('Add button animation', () => {
    it('button works correctly with framer-motion whileTap animation', () => {
      render(<DishCard dish={mockDish} />);
      const addButton = screen.getByRole('button', { name: 'Add' });

      // Verify button still works correctly
      fireEvent.click(addButton);

      const { items } = useCartStore.getState();
      expect(items).toHaveLength(1);
      expect(items[0].dishId).toBe('1');
    });

    it('button maintains interaction while animating', () => {
      render(<DishCard dish={mockDish} />);
      const addButton = screen.getByRole('button', { name: 'Add' });

      // Multiple rapid clicks should all register
      fireEvent.click(addButton);
      fireEvent.click(addButton);
      fireEvent.click(addButton);

      const { items } = useCartStore.getState();
      expect(items).toHaveLength(1);
      expect(items[0].quantity).toBe(3);
    });
  });
});
