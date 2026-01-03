import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Dish } from '../../menu/types';

export interface CartItem {
  dishId: string;
  quantity: number;
  dish: Dish;
  note?: string;
}

interface CartStore {
  items: CartItem[];
  addItem: (dish: Dish) => void;
  removeItem: (dishId: string) => void;
  updateQuantity: (dishId: string, quantity: number) => void;
  updateNote: (dishId: string, note: string) => void;
  clearCart: () => void;
}

// Computed selectors
const computeTotalItems = (items: CartItem[]): number =>
  items.reduce((sum, item) => sum + item.quantity, 0);

const computeSubtotal = (items: CartItem[]): number =>
  items.reduce((sum, item) => {
    const price = parseFloat(item.dish.price);
    return sum + (isNaN(price) ? 0 : price) * item.quantity;
  }, 0);

export interface CartState extends CartStore {
  totalItems: number;
  subtotal: number;
}

const useCartStoreBase = create<CartStore>()(
  persist(
    (set) => ({
      items: [],

      addItem: (dish: Dish) => {
        set((state) => {
          const existingItem = state.items.find((item) => item.dishId === dish.id);

          if (existingItem) {
            return {
              items: state.items.map((item) =>
                item.dishId === dish.id
                  ? { ...item, quantity: item.quantity + 1 }
                  : item
              ),
            };
          }

          return {
            items: [...state.items, { dishId: dish.id, quantity: 1, dish }],
          };
        });
      },

      removeItem: (dishId: string) => {
        set((state) => ({
          items: state.items.filter((item) => item.dishId !== dishId),
        }));
      },

      updateQuantity: (dishId: string, quantity: number) => {
        set((state) => ({
          items:
            quantity <= 0
              ? state.items.filter((item) => item.dishId !== dishId)
              : state.items.map((item) =>
                  item.dishId === dishId ? { ...item, quantity } : item
                ),
        }));
      },

      updateNote: (dishId: string, note: string) => {
        set((state) => ({
          items: state.items.map((item) =>
            item.dishId === dishId ? { ...item, note } : item
          ),
        }));
      },

      clearCart: () => {
        set({ items: [] });
      },
    }),
    {
      name: 'asian-food-cart',
    }
  )
);

// Wrapper that adds computed values
export const useCartStore = Object.assign(
  () => {
    const state = useCartStoreBase();
    return {
      ...state,
      totalItems: computeTotalItems(state.items),
      subtotal: computeSubtotal(state.items),
    };
  },
  {
    getState: (): CartState => {
      const state = useCartStoreBase.getState();
      return {
        ...state,
        totalItems: computeTotalItems(state.items),
        subtotal: computeSubtotal(state.items),
      };
    },
    setState: useCartStoreBase.setState,
    subscribe: useCartStoreBase.subscribe,
    persist: useCartStoreBase.persist,
  }
);
