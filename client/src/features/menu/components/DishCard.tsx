import { useRef } from 'react';
import { motion } from 'framer-motion';
import { useCartStore } from '../../cart/store/cartStore';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import type { Dish } from '../types';

interface DishCardProps {
  dish: Dish;
  onClick?: () => void;
  onAddToCart?: (buttonRect: DOMRect) => void;
}

export function DishCard({ dish, onClick, onAddToCart }: DishCardProps) {
  const { addItem } = useCartStore();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const priceValue = parseFloat(dish.price);
  const formattedPrice = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(isNaN(priceValue) ? 0 : priceValue);

  const isAvailable = dish.isAvailable;

  const handleClick = () => {
    if (isAvailable && onClick) {
      onClick();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.key === 'Enter' || e.key === ' ') && isAvailable && onClick) {
      e.preventDefault();
      onClick();
    }
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isAvailable) {
      addItem(dish);
      // Trigger animation with button position
      if (buttonRef.current && onAddToCart) {
        const rect = buttonRef.current.getBoundingClientRect();
        onAddToCart(rect);
      }
    }
  };

  return (
    <div
      className={`bg-white rounded-[24px] p-6 shadow-sm transition-shadow relative ${
        isAvailable
          ? `hover:shadow-md ${onClick ? 'cursor-pointer' : ''}`
          : 'opacity-60 cursor-not-allowed'
      }`}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick && isAvailable ? 0 : undefined}
      aria-disabled={!isAvailable}
    >
      {/* Out of Stock Badge */}
      {!isAvailable && (
        <span className="absolute top-4 left-4 bg-red-500 text-white text-xs font-semibold px-3 py-1 rounded-full z-10">
          Out of Stock
        </span>
      )}

      <div className="flex flex-col items-center text-center">
        {/* Circular Image Mask */}
        <div className="aspect-square w-32 h-32 overflow-hidden rounded-full mb-4">
          <img
            src={dish.image}
            alt={dish.name}
            className="h-full w-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/placeholder-dish.jpg';
            }}
          />
        </div>

        {/* Dish Name */}
        <h3 className="text-lg font-semibold text-gray-900 mb-2">{dish.name}</h3>

        {/* Price */}
        <p className="text-xl font-bold" style={{ color: '#FFB800' }}>
          {formattedPrice}
        </p>

        {/* Add to Cart Button */}
        {isAvailable && (
          <motion.button
            ref={buttonRef}
            onClick={handleAddToCart}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
            className="mt-4 w-full bg-[#FFB800] hover:bg-[#E5A600] text-white font-semibold py-2 px-4 rounded-full transition-colors"
          >
            Add
          </motion.button>
        )}
      </div>
    </div>
  );
}
