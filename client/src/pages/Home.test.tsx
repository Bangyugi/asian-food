import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Home from './Home';
import { useDishes } from '../features/menu/hooks/useDishes';
import { useAuthStore } from '../stores/authStore';
import { AddToCartAnimationProvider } from '../features/cart/components/AddToCartAnimation';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';

// Mock framer-motion to avoid animation issues in tests
vi.mock('framer-motion', async () => {
  const actual = await vi.importActual('framer-motion');
  return {
    ...actual,
    motion: {
      div: ({ children, ...props }: React.ComponentProps<'div'>) => (
        <div {...props}>{children}</div>
      ),
      img: (props: React.ComponentProps<'img'>) => <img {...props} />,
      button: ({ children, ...props }: React.ComponentProps<'button'>) => (
        <button {...props}>{children}</button>
      ),
    },
    AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  };
});

// Helper to wrap component with required providers
const renderWithProviders = (ui: React.ReactElement) => {
  return render(
    <MemoryRouter>
      <AddToCartAnimationProvider>
        {ui}
      </AddToCartAnimationProvider>
    </MemoryRouter>
  );
};

// Mock hooks
vi.mock('../features/menu/hooks/useDishes', () => ({
  useDishes: vi.fn(),
}));

vi.mock('../stores/authStore', () => ({
  useAuthStore: vi.fn(),
}));

const mockDishes = [
  { id: '1', name: 'Pad Thai', description: 'Noodles', category: 'NOODLES', price: '12.00', image: 'img.jpg', isAvailable: true },
  { id: '2', name: 'Fried Rice', description: 'Rice dish', category: 'RICE', price: '10.00', image: 'img.jpg', isAvailable: true },
];

describe('Home Page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (useAuthStore as any).mockReturnValue({
      isAuthenticated: false,
      user: null,
      logout: vi.fn(),
    });
    (useDishes as any).mockReturnValue({
      data: mockDishes,
      isLoading: false,
      error: null,
    });
  });

  it('renders menu grid with dishes', () => {
    renderWithProviders(<Home />);
    expect(screen.getByText('Pad Thai')).toBeInTheDocument();
    expect(screen.getByText('Fried Rice')).toBeInTheDocument();
  });

  it('filters dishes by search query (Client-side)', async () => {
    renderWithProviders(<Home />);

    const searchInput = screen.getByPlaceholderText(/search/i);
    fireEvent.change(searchInput, { target: { value: 'Rice' } });

    // Wait for debounce
    await waitFor(() => {
      expect(screen.queryByText('Pad Thai')).not.toBeInTheDocument();
      expect(screen.getByText('Fried Rice')).toBeInTheDocument();
    }, { timeout: 1000 });
  });

  it('updates category state when filter clicked (Server-side trigger)', async () => {
    renderWithProviders(<Home />);

    const noodleTab = screen.getByText('NOODLES');
    fireEvent.click(noodleTab);

    await waitFor(() => {
      expect(useDishes).toHaveBeenCalledWith('NOODLES');
    });
  });

  describe('Modal integration', () => {
    it('opens modal when clicking on an available dish card', async () => {
      renderWithProviders(<Home />);

      const padThaiCard = screen.getByText('Pad Thai').closest('div[class*="rounded-"]');
      fireEvent.click(padThaiCard!);

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });
    });

    it('displays dish details in the modal', async () => {
      renderWithProviders(<Home />);

      const padThaiCard = screen.getByText('Pad Thai').closest('div[class*="rounded-"]');
      fireEvent.click(padThaiCard!);

      await waitFor(() => {
        // Modal shows dish details
        const dialog = screen.getByRole('dialog');
        expect(dialog).toBeInTheDocument();
        // Check for Add to Cart button which only exists in modal
        expect(screen.getByRole('button', { name: /add to cart/i })).toBeInTheDocument();
        // Check description is shown in modal
        expect(screen.getByText('Noodles')).toBeInTheDocument();
      });
    });

    it('closes modal when close button is clicked', async () => {
      renderWithProviders(<Home />);

      const padThaiCard = screen.getByText('Pad Thai').closest('div[class*="rounded-"]');
      fireEvent.click(padThaiCard!);

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      const closeButton = screen.getByRole('button', { name: /close/i });
      fireEvent.click(closeButton);

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
    });

    it('does not open modal for unavailable dish', async () => {
      const dishesWithUnavailable = [
        ...mockDishes,
        { id: '3', name: 'Sushi', description: 'Out of stock', category: 'RICE', price: '15.00', image: 'img.jpg', isAvailable: false },
      ];
      (useDishes as any).mockReturnValue({
        data: dishesWithUnavailable,
        isLoading: false,
        error: null,
      });

      renderWithProviders(<Home />);

      const sushiCard = screen.getByText('Sushi').closest('div[class*="rounded-"]');
      fireEvent.click(sushiCard!);

      // Modal should not open
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('displays Out of Stock badge for unavailable dishes', () => {
      const dishesWithUnavailable = [
        ...mockDishes,
        { id: '3', name: 'Sushi', description: 'Out of stock', category: 'RICE', price: '15.00', image: 'img.jpg', isAvailable: false },
      ];
      (useDishes as any).mockReturnValue({
        data: dishesWithUnavailable,
        isLoading: false,
        error: null,
      });

      renderWithProviders(<Home />);

      expect(screen.getByText('Out of Stock')).toBeInTheDocument();
    });
  });

  describe('Hero and OnboardingSteps integration', () => {
    it('displays Hero headline', () => {
      renderWithProviders(<Home />);
      expect(screen.getByText('Delicious Asian Food Delivered to You')).toBeInTheDocument();
    });

    it('displays Order Now CTA button', () => {
      renderWithProviders(<Home />);
      expect(screen.getByRole('button', { name: /order now/i })).toBeInTheDocument();
    });

    it('displays OnboardingSteps with 4 steps', () => {
      renderWithProviders(<Home />);
      expect(screen.getByRole('heading', { name: /choose/i })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /add/i })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /delivery/i })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /enjoy/i })).toBeInTheDocument();
    });

    it('menu section has id for anchor scroll', () => {
      const { container } = renderWithProviders(<Home />);
      const menuSection = container.querySelector('#menu-section');
      expect(menuSection).toBeInTheDocument();
    });

    it('Order Now button triggers scroll to menu section', () => {
      const scrollIntoViewMock = vi.fn();
      const originalGetElementById = document.getElementById;
      document.getElementById = vi.fn().mockReturnValue({
        scrollIntoView: scrollIntoViewMock,
      });

      renderWithProviders(<Home />);

      const orderButton = screen.getByRole('button', { name: /order now/i });
      fireEvent.click(orderButton);

      expect(document.getElementById).toHaveBeenCalledWith('menu-section');
      expect(scrollIntoViewMock).toHaveBeenCalledWith({ behavior: 'smooth' });

      document.getElementById = originalGetElementById;
    });
  });
});
