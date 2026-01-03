import { render, screen, act } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AddToCartAnimationProvider, useAddToCartAnimation } from './AddToCartAnimation';
import { MotionGlobalConfig } from 'framer-motion';

// Test component that uses the animation hook
function TestComponent() {
  const { triggerAnimation, isAnimating } = useAddToCartAnimation();

  return (
    <div>
      <button
        data-testid="trigger-btn"
        onClick={() =>
          triggerAnimation({
            startX: 100,
            startY: 100,
            endX: 300,
            endY: 50,
          })
        }
      >
        Trigger
      </button>
      <span data-testid="animating">{isAnimating ? 'true' : 'false'}</span>
    </div>
  );
}

describe('AddToCartAnimation', () => {
  beforeEach(() => {
    MotionGlobalConfig.skipAnimations = true;
    vi.useFakeTimers();
  });

  it('provides animation context to children', () => {
    render(
      <AddToCartAnimationProvider>
        <TestComponent />
      </AddToCartAnimationProvider>
    );
    expect(screen.getByTestId('trigger-btn')).toBeInTheDocument();
  });

  it('isAnimating is false by default', () => {
    render(
      <AddToCartAnimationProvider>
        <TestComponent />
      </AddToCartAnimationProvider>
    );
    expect(screen.getByTestId('animating')).toHaveTextContent('false');
  });

  it('triggerAnimation sets isAnimating to true', async () => {
    render(
      <AddToCartAnimationProvider>
        <TestComponent />
      </AddToCartAnimationProvider>
    );

    act(() => {
      screen.getByTestId('trigger-btn').click();
    });

    expect(screen.getByTestId('animating')).toHaveTextContent('true');
  });

  it('renders flying element when animation is triggered', () => {
    render(
      <AddToCartAnimationProvider>
        <TestComponent />
      </AddToCartAnimationProvider>
    );

    act(() => {
      screen.getByTestId('trigger-btn').click();
    });

    expect(screen.getByTestId('flying-element')).toBeInTheDocument();
  });

  it('flying element has correct initial position', () => {
    render(
      <AddToCartAnimationProvider>
        <TestComponent />
      </AddToCartAnimationProvider>
    );

    act(() => {
      screen.getByTestId('trigger-btn').click();
    });

    const flyingElement = screen.getByTestId('flying-element');
    expect(flyingElement).toHaveStyle({ left: '100px', top: '100px' });
  });
});
