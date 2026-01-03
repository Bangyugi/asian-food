import { describe, it, expect, beforeEach } from 'vitest';
import { useCartStore } from './cartStore';
import type { Dish } from '../../menu/types';

const mockDish: Dish = {
  id: 'dish-1',
  name: 'Pad Thai',
  description: 'Classic Thai noodles',
  price: '12.99',
  category: 'NOODLES',
  image: '/pad-thai.jpg',
  isAvailable: true,
  createdAt: '2024-01-01',
  updatedAt: '2024-01-01',
};

const mockDish2: Dish = {
  id: 'dish-2',
  name: 'Fried Rice',
  description: 'Delicious fried rice',
  price: '10.50',
  category: 'RICE',
  image: '/fried-rice.jpg',
  isAvailable: true,
  createdAt: '2024-01-01',
  updatedAt: '2024-01-01',
};

describe('useCartStore', () => {
  beforeEach(() => {
    // Reset store state before each test
    useCartStore.getState().clearCart();
    // Clear localStorage
    localStorage.clear();
  });

  describe('addItem', () => {
    it('should add a new item to the cart', () => {
      const { addItem } = useCartStore.getState();

      addItem(mockDish);

      const updatedItems = useCartStore.getState().items;
      expect(updatedItems).toHaveLength(1);
      expect(updatedItems[0]).toEqual({
        dishId: 'dish-1',
        quantity: 1,
        dish: mockDish,
      });
    });

    it('should increment quantity if item already exists', () => {
      const { addItem } = useCartStore.getState();

      addItem(mockDish);
      addItem(mockDish);

      const updatedItems = useCartStore.getState().items;
      expect(updatedItems).toHaveLength(1);
      expect(updatedItems[0].quantity).toBe(2);
    });

    it('should add multiple different items', () => {
      const { addItem } = useCartStore.getState();

      addItem(mockDish);
      addItem(mockDish2);

      const updatedItems = useCartStore.getState().items;
      expect(updatedItems).toHaveLength(2);
    });
  });

  describe('computed values', () => {
    it('should calculate totalItems correctly', () => {
      const { addItem } = useCartStore.getState();

      addItem(mockDish);
      addItem(mockDish);
      addItem(mockDish2);

      const totalItems = useCartStore.getState().totalItems;
      expect(totalItems).toBe(3);
    });

    it('should calculate subtotal correctly', () => {
      const { addItem } = useCartStore.getState();

      addItem(mockDish); // 12.99
      addItem(mockDish); // 12.99
      addItem(mockDish2); // 10.50

      const subtotal = useCartStore.getState().subtotal;
      // 12.99 * 2 + 10.50 = 36.48
      expect(subtotal).toBeCloseTo(36.48, 2);
    });

    it('should return 0 for empty cart', () => {
      const { totalItems, subtotal } = useCartStore.getState();

      expect(totalItems).toBe(0);
      expect(subtotal).toBe(0);
    });

    it('should handle invalid price gracefully', () => {
      const invalidPriceDish: Dish = {
        ...mockDish,
        id: 'invalid-price',
        price: 'not-a-number',
      };
      const { addItem } = useCartStore.getState();

      addItem(invalidPriceDish);
      addItem(mockDish); // 12.99

      const subtotal = useCartStore.getState().subtotal;
      // Invalid price should be treated as 0, so only mockDish contributes
      expect(subtotal).toBeCloseTo(12.99, 2);
    });
  });

  describe('updateNote', () => {
    it('should add a note to a cart item', () => {
      const { addItem, updateNote } = useCartStore.getState();

      addItem(mockDish);
      updateNote(mockDish.id, 'extra spicy');

      const items = useCartStore.getState().items;
      expect(items[0].note).toBe('extra spicy');
    });

    it('should update an existing note', () => {
      const { addItem, updateNote } = useCartStore.getState();

      addItem(mockDish);
      updateNote(mockDish.id, 'extra spicy');
      updateNote(mockDish.id, 'no onions');

      const items = useCartStore.getState().items;
      expect(items[0].note).toBe('no onions');
    });

    it('should clear note when empty string is passed', () => {
      const { addItem, updateNote } = useCartStore.getState();

      addItem(mockDish);
      updateNote(mockDish.id, 'extra spicy');
      updateNote(mockDish.id, '');

      const items = useCartStore.getState().items;
      expect(items[0].note).toBe('');
    });

    it('should not affect other items when updating note', () => {
      const { addItem, updateNote } = useCartStore.getState();

      addItem(mockDish);
      addItem(mockDish2);
      updateNote(mockDish.id, 'extra spicy');

      const items = useCartStore.getState().items;
      expect(items[0].note).toBe('extra spicy');
      expect(items[1].note).toBeUndefined();
    });

    it('should do nothing when updating note for non-existent item', () => {
      const { addItem, updateNote } = useCartStore.getState();

      addItem(mockDish);
      updateNote('non-existent-id', 'some note');

      const items = useCartStore.getState().items;
      expect(items).toHaveLength(1);
      expect(items[0].note).toBeUndefined();
    });
  });

  describe('persistence', () => {
    it('should persist cart to localStorage', () => {
      const { addItem } = useCartStore.getState();

      addItem(mockDish);

      // Check localStorage has the cart data
      const storedData = localStorage.getItem('asian-food-cart');
      expect(storedData).toBeTruthy();

      const parsed = JSON.parse(storedData!);
      expect(parsed.state.items).toHaveLength(1);
    });

    it('should persist notes to localStorage', () => {
      const { addItem, updateNote } = useCartStore.getState();

      addItem(mockDish);
      updateNote(mockDish.id, 'extra spicy');

      const storedData = localStorage.getItem('asian-food-cart');
      expect(storedData).toBeTruthy();

      const parsed = JSON.parse(storedData!);
      expect(parsed.state.items[0].note).toBe('extra spicy');
    });
  });

  describe('removeItem', () => {
    it('should remove an item from cart', () => {
      const { addItem, removeItem } = useCartStore.getState();

      addItem(mockDish);
      addItem(mockDish2);
      expect(useCartStore.getState().items).toHaveLength(2);

      removeItem(mockDish.id);

      const items = useCartStore.getState().items;
      expect(items).toHaveLength(1);
      expect(items[0].dishId).toBe('dish-2');
    });

    it('should do nothing when removing non-existent item', () => {
      const { addItem, removeItem } = useCartStore.getState();

      addItem(mockDish);
      removeItem('non-existent-id');

      expect(useCartStore.getState().items).toHaveLength(1);
    });

    it('should update totalItems and subtotal after removal', () => {
      const { addItem, removeItem } = useCartStore.getState();

      addItem(mockDish);
      addItem(mockDish2);

      removeItem(mockDish.id);

      expect(useCartStore.getState().totalItems).toBe(1);
      expect(useCartStore.getState().subtotal).toBeCloseTo(10.5, 2);
    });
  });

  describe('updateQuantity', () => {
    it('should update quantity of an item', () => {
      const { addItem, updateQuantity } = useCartStore.getState();

      addItem(mockDish);
      updateQuantity(mockDish.id, 5);

      const items = useCartStore.getState().items;
      expect(items[0].quantity).toBe(5);
    });

    it('should remove item when quantity is set to 0 or less', () => {
      const { addItem, updateQuantity } = useCartStore.getState();

      addItem(mockDish);
      updateQuantity(mockDish.id, 0);

      expect(useCartStore.getState().items).toHaveLength(0);
    });

    it('should remove item when quantity is negative', () => {
      const { addItem, updateQuantity } = useCartStore.getState();

      addItem(mockDish);
      updateQuantity(mockDish.id, -1);

      expect(useCartStore.getState().items).toHaveLength(0);
    });

    it('should update totalItems after quantity change', () => {
      const { addItem, updateQuantity } = useCartStore.getState();

      addItem(mockDish);
      addItem(mockDish2);
      updateQuantity(mockDish.id, 3);

      expect(useCartStore.getState().totalItems).toBe(4); // 3 + 1
    });

    it('should update subtotal after quantity change', () => {
      const { addItem, updateQuantity } = useCartStore.getState();

      addItem(mockDish); // 12.99
      updateQuantity(mockDish.id, 3);

      expect(useCartStore.getState().subtotal).toBeCloseTo(38.97, 2); // 12.99 * 3
    });
  });

  describe('clearCart', () => {
    it('should clear all items from cart', () => {
      const { addItem, clearCart } = useCartStore.getState();

      addItem(mockDish);
      addItem(mockDish2);

      expect(useCartStore.getState().items).toHaveLength(2);

      clearCart();

      expect(useCartStore.getState().items).toHaveLength(0);
      expect(useCartStore.getState().totalItems).toBe(0);
      expect(useCartStore.getState().subtotal).toBe(0);
    });
  });
});
