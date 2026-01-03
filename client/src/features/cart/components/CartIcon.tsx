import { forwardRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ShoppingCartIcon } from '@heroicons/react/24/outline';
import { useCartStore } from '../store/cartStore';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import { CartDrawer } from './CartDrawer';

interface CartIconProps {
  shouldPulse?: boolean;
}

export const CartIcon = forwardRef<HTMLDivElement, CartIconProps>(
  function CartIcon({ shouldPulse = false }, ref) {
     const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const { totalItems } = useCartStore();
    const prefersReducedMotion = useReducedMotion();
    
    const displayCount = totalItems > 9 ? '9+' : totalItems.toString();

    // Disable pulse animation if user prefers reduced motion
    const pulseAnimation = shouldPulse && !prefersReducedMotion
      ? { scale: [1, 1.2, 1] }
      : {};

    return (
      <>
      <motion.div
        ref={ref}
        data-testid="cart-icon"
        className="relative cursor-pointer p-2"
        animate={pulseAnimation}
        transition={{ duration: 0.3 }}
        onClick={() => setIsDrawerOpen(true)}

      >
        <ShoppingCartIcon className="h-6 w-6 text-gray-700" />
        {totalItems > 0 && (
          <span
            data-testid="cart-badge"
            className="absolute -top-1 -right-1 bg-[#FFB800] text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center"
          >
            {displayCount}
          </span>
        )}
      </motion.div>
        <CartDrawer isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} />
      </>
    );
  }
);
