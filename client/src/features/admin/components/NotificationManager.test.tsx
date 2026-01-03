import { render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NotificationManager } from "./NotificationManager";
import type { Order } from "types";

// Mock react-hot-toast
vi.mock("react-hot-toast", () => ({
  default: {
    custom: vi.fn(),
    dismiss: vi.fn(),
  },
  Toaster: ({ children }: { children?: React.ReactNode }) => (
    <div data-testid="toaster">{children}</div>
  ),
}));

// Mock useSoundPlayer with spies we can assert on
const mockPlayNotificationSound = vi.fn();
const mockEnableSound = vi.fn();
vi.mock("../../../hooks/useSoundPlayer", () => ({
  useSoundPlayer: () => ({
    playNotificationSound: mockPlayNotificationSound,
    enableSound: mockEnableSound,
    isEnabled: false,
  }),
}));

const createMockOrder = (
  id: string,
  createdAt: string = new Date().toISOString()
): Order => ({
  id,
  customerId: "customer-1",
  customerName: "John Doe",
  customerPhone: "555-1234",
  deliveryAddress: "123 Main St",
  totalPrice: 25.99,
  status: "PENDING",
  createdAt,
  updatedAt: createdAt,
});

describe("NotificationManager", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPlayNotificationSound.mockClear();
    mockEnableSound.mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders Toaster component", () => {
    render(
      <NotificationManager orders={[]} isLoading={false} onOrderClick={vi.fn()} />
    );

    expect(screen.getByTestId("toaster")).toBeInTheDocument();
  });

  it("does not show notifications during initial load", async () => {
    const toast = await import("react-hot-toast");

    render(
      <NotificationManager
        orders={[createMockOrder("order-1")]}
        isLoading={true}
        onOrderClick={vi.fn()}
      />
    );

    expect(toast.default.custom).not.toHaveBeenCalled();
  });

  it("does not show notifications for initial orders after load completes", async () => {
    const toast = await import("react-hot-toast");

    render(
      <NotificationManager
        orders={[createMockOrder("order-1")]}
        isLoading={false}
        onOrderClick={vi.fn()}
      />
    );

    expect(toast.default.custom).not.toHaveBeenCalled();
  });

  it("shows notification and plays sound when new order arrives", async () => {
    const toast = await import("react-hot-toast");
    const onOrderClick = vi.fn();

    const { rerender } = render(
      <NotificationManager
        orders={[createMockOrder("order-1")]}
        isLoading={false}
        onOrderClick={onOrderClick}
      />
    );

    // Add a new order
    rerender(
      <NotificationManager
        orders={[createMockOrder("order-1"), createMockOrder("order-2")]}
        isLoading={false}
        onOrderClick={onOrderClick}
      />
    );

    await waitFor(() => {
      expect(toast.default.custom).toHaveBeenCalled();
    });

    // Verify sound was played (AC#2: Audio Alert)
    expect(mockPlayNotificationSound).toHaveBeenCalled();
  });

  it("handles undefined orders gracefully", () => {
    expect(() => {
      render(
        <NotificationManager
          orders={undefined}
          isLoading={false}
          onOrderClick={vi.fn()}
        />
      );
    }).not.toThrow();
  });
});
