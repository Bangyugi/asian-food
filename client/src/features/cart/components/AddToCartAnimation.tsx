import {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useReducedMotion } from '../../../hooks/useReducedMotion';

interface AnimationCoordinates {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

interface AddToCartAnimationContextValue {
  triggerAnimation: (coords: AnimationCoordinates) => void;
  isAnimating: boolean;
  cartIconRef: React.RefObject<HTMLDivElement | null>;
  shouldPulseCart: boolean;
}

const AddToCartAnimationContext = createContext<AddToCartAnimationContextValue | null>(null);

export function useAddToCartAnimation() {
  const context = useContext(AddToCartAnimationContext);
  if (!context) {
    throw new Error('useAddToCartAnimation must be used within AddToCartAnimationProvider');
  }
  return context;
}

interface AddToCartAnimationProviderProps {
  children: ReactNode;
}

export function AddToCartAnimationProvider({ children }: AddToCartAnimationProviderProps) {
  const [isAnimating, setIsAnimating] = useState(false);
  const [shouldPulseCart, setShouldPulseCart] = useState(false);
  const [coords, setCoords] = useState<AnimationCoordinates | null>(null);
  const cartIconRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const triggerAnimation = useCallback((newCoords: AnimationCoordinates) => {
    // If user prefers reduced motion, skip the flying animation
    // and just pulse the cart immediately
    if (prefersReducedMotion) {
      setShouldPulseCart(true);
      setTimeout(() => setShouldPulseCart(false), 300);
      return;
    }

    setCoords(newCoords);
    setIsAnimating(true);
  }, [prefersReducedMotion]);

  const handleAnimationComplete = useCallback(() => {
    setIsAnimating(false);
    setCoords(null);
    // Trigger cart pulse
    setShouldPulseCart(true);
    setTimeout(() => setShouldPulseCart(false), 300);
  }, []);

  return (
    <AddToCartAnimationContext.Provider
      value={{
        triggerAnimation,
        isAnimating,
        cartIconRef,
        shouldPulseCart,
      }}
    >
      {children}
      <AnimatePresence>
        {isAnimating && coords && (
          <FlyingElement
            startX={coords.startX}
            startY={coords.startY}
            endX={coords.endX}
            endY={coords.endY}
            onComplete={handleAnimationComplete}
          />
        )}
      </AnimatePresence>
    </AddToCartAnimationContext.Provider>
  );
}

interface FlyingElementProps {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  onComplete: () => void;
}

function FlyingElement({ startX, startY, endX, endY, onComplete }: FlyingElementProps) {
  return createPortal(
    <motion.div
      data-testid="flying-element"
      className="fixed pointer-events-none z-50"
      style={{
        left: startX,
        top: startY,
      }}
      initial={{
        scale: 1,
        opacity: 1,
      }}
      animate={{
        x: endX - startX,
        y: endY - startY,
        scale: 0.5,
        opacity: 0.8,
      }}
      exit={{
        opacity: 0,
        scale: 0,
      }}
      transition={{
        duration: 0.5,
        ease: [0.45, 0, 0.55, 1], // Custom easing for smooth arc feel
      }}
      onAnimationComplete={onComplete}
    >
      <div className="w-4 h-4 bg-[#FFB800] rounded-full shadow-lg" />
    </motion.div>,
    document.body
  );
}
