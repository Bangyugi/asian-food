import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { OnboardingSteps } from './OnboardingSteps';

describe('OnboardingSteps', () => {
  describe('AC #3: Onboarding Grid', () => {
    it('displays all 4 onboarding steps', () => {
      render(<OnboardingSteps />);
      // Check for step titles (exact match to avoid matching descriptions)
      expect(screen.getByRole('heading', { name: /choose/i })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /add/i })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /delivery/i })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /enjoy/i })).toBeInTheDocument();
    });

    it('renders 4 informational cards', () => {
      const { container } = render(<OnboardingSteps />);
      const cards = container.querySelectorAll('[data-testid="onboarding-card"]');
      expect(cards.length).toBe(4);
    });
  });

  describe('AC #4: Clean & Airy Aesthetic', () => {
    it('cards have white background', () => {
      const { container } = render(<OnboardingSteps />);
      const cards = container.querySelectorAll('[data-testid="onboarding-card"]');
      cards.forEach((card) => {
        expect(card).toHaveClass('bg-white');
      });
    });

    it('cards have 24px rounded corners', () => {
      const { container } = render(<OnboardingSteps />);
      const cards = container.querySelectorAll('[data-testid="onboarding-card"]');
      cards.forEach((card) => {
        expect(card).toHaveClass('rounded-[24px]');
      });
    });

    it('cards have soft shadows', () => {
      const { container } = render(<OnboardingSteps />);
      const cards = container.querySelectorAll('[data-testid="onboarding-card"]');
      cards.forEach((card) => {
        expect(card.className).toMatch(/shadow/);
      });
    });
  });

  describe('AC #5: Responsiveness', () => {
    it('grid container has responsive column classes', () => {
      const { container } = render(<OnboardingSteps />);
      const grid = container.querySelector('[data-testid="onboarding-grid"]');
      expect(grid).toHaveClass('grid');
      // Should have responsive grid columns (1-2 on mobile, 4 on desktop)
      expect(grid?.className).toMatch(/grid-cols/);
    });
  });
});
