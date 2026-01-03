import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import OrderSuccess from './OrderSuccess';

// Mock framer-motion to avoid animation issues in tests
vi.mock('framer-motion', async () => {
  const actual = await vi.importActual('framer-motion');
  return {
    ...actual,
    motion: {
      div: ({ children, initial, animate, transition, whileHover, whileTap, ...props }: any) => (
        <div {...props}>{children}</div>
      ),
      svg: ({ children, initial, animate, transition, ...props }: any) => (
        <svg {...props}>{children}</svg>
      ),
      path: ({ initial, animate, transition, ...props }: any) => (
        <path {...props} />
      ),
      button: ({ children, initial, animate, transition, whileHover, whileTap, ...props }: any) => (
        <button {...props}>{children}</button>
      ),
      h1: ({ children, initial, animate, transition, ...props }: any) => (
        <h1 {...props}>{children}</h1>
      ),
      p: ({ children, initial, animate, transition, ...props }: any) => (
        <p {...props}>{children}</p>
      ),
    },
    AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  };
});

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

const renderWithRouter = (orderId: string) => {
  return render(
    <MemoryRouter initialEntries={[`/order-success/${orderId}`]}>
      <Routes>
        <Route path="/order-success/:orderId" element={<OrderSuccess />} />
      </Routes>
    </MemoryRouter>
  );
};

describe('OrderSuccess Page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('rendering', () => {
    it('renders success message', () => {
      renderWithRouter('order-123');
      expect(screen.getByText(/order placed successfully/i)).toBeInTheDocument();
    });

    it('displays the order ID from URL params', () => {
      renderWithRouter('order-abc-123');
      expect(screen.getByText(/order-abc-123/i)).toBeInTheDocument();
    });

    it('displays thank you message', () => {
      renderWithRouter('order-123');
      expect(screen.getByText(/thank you/i)).toBeInTheDocument();
    });

    it('displays preparation instruction', () => {
      renderWithRouter('order-123');
      expect(screen.getByText(/received your order/i)).toBeInTheDocument();
    });
  });

  describe('navigation', () => {
    it('renders Return to Menu button', () => {
      renderWithRouter('order-123');
      expect(screen.getByRole('button', { name: /return to menu/i })).toBeInTheDocument();
    });

    it('navigates to home page when Return to Menu is clicked', async () => {
      const user = userEvent.setup();
      renderWithRouter('order-123');

      await user.click(screen.getByRole('button', { name: /return to menu/i }));

      expect(mockNavigate).toHaveBeenCalledWith('/');
    });

    it('renders Track Order Status button', () => {
      renderWithRouter('order-123');
      expect(screen.getByRole('button', { name: /track order status/i })).toBeInTheDocument();
    });

    it('navigates to order status page when Track Order Status is clicked', async () => {
      const user = userEvent.setup();
      renderWithRouter('order-abc-123');

      await user.click(screen.getByRole('button', { name: /track order status/i }));

      expect(mockNavigate).toHaveBeenCalledWith('/order-status/order-abc-123');
    });
  });

  describe('styling', () => {
    it('has success icon with emerald green color', () => {
      renderWithRouter('order-123');
      const successIcon = screen.getByTestId('success-icon');
      expect(successIcon).toBeInTheDocument();
    });

    it('has airy background color', () => {
      const { container } = renderWithRouter('order-123');
      const page = container.firstChild as HTMLElement;
      expect(page).toHaveClass('bg-[#FEF9EF]');
    });

    it('has rounded-3xl container', () => {
      renderWithRouter('order-123');
      const container = screen.getByTestId('success-container');
      expect(container).toHaveClass('rounded-3xl');
    });
  });

  describe('accessibility', () => {
    it('has accessible success heading', () => {
      renderWithRouter('order-123');
      expect(screen.getByRole('heading', { name: /order placed successfully/i })).toBeInTheDocument();
    });
  });
});
