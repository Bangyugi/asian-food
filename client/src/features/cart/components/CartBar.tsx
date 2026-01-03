import { useState } from 'react';
import { ShoppingBagIcon } from '@heroicons/react/24/outline';
import { AnimatePresence, motion } from 'framer-motion';
import { useCartStore } from '../store/cartStore';
import { CartDrawer } from './CartDrawer';

export function CartBar() {
  const { items, totalItems, subtotal } = useCartStore();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const hasItems = items.length > 0;

  return (
    <>
      <AnimatePresence>
        {hasItems && (
          <motion.div
            key="cart-bar"
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            data-testid="cart-bar"
            onClick={() => setIsDrawerOpen(true)}
            className="fixed bottom-0 left-0 right-0 z-50 bg-white shadow-[0_-4px_20px_rgba(0,0,0,0.1)] rounded-t-3xl cursor-pointer"
          >
            <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
              {/* Left side: Icon and item count */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                  <ShoppingBagIcon className="w-5 h-5 text-gray-700" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">
                    {totalItems} {totalItems === 1 ? 'item' : 'items'}
                  </p>
                  <p className="text-sm text-gray-500">Tap to view cart</p>
                </div>
              </div>

              {/* Right side: Subtotal */}
              <div className="flex items-center gap-3">
                <span className="text-lg font-semibold text-gray-900">
                  ${subtotal.toFixed(2)}
                </span>
                <div className="py-2 px-4 rounded-xl font-semibold text-black bg-primary">
                  View Cart
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <CartDrawer isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} />
    </>
  );
}
