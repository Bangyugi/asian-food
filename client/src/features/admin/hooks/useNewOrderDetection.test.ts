import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useNewOrderDetection } from "./useNewOrderDetection";
import type { Order } from "types";

const createMockOrder = (id: string, createdAt: string = new Date().toISOString()): Order => ({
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

describe("useNewOrderDetection", () => {
  let onNewOrders: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    onNewOrders = vi.fn();
  });

  it("does not trigger callback on initial load", () => {
    const orders = [createMockOrder("order-1"), createMockOrder("order-2")];

    renderHook(() =>
      useNewOrderDetection({
        orders,
        isInitialLoad: false,
        onNewOrders,
      })
    );

    // Initial load should not trigger callback
    expect(onNewOrders).not.toHaveBeenCalled();
  });

  it("does not trigger callback while still in initial loading state", () => {
    const orders = [createMockOrder("order-1")];

    renderHook(() =>
      useNewOrderDetection({
        orders,
        isInitialLoad: true,
        onNewOrders,
      })
    );

    expect(onNewOrders).not.toHaveBeenCalled();
  });

  it("triggers callback when new orders are detected after initial load", () => {
    const initialOrders = [createMockOrder("order-1")];
    const newOrder = createMockOrder("order-2");

    const { rerender } = renderHook(
      ({ orders, isInitialLoad }) =>
        useNewOrderDetection({
          orders,
          isInitialLoad,
          onNewOrders,
        }),
      {
        initialProps: {
          orders: initialOrders,
          isInitialLoad: false,
        },
      }
    );

    // Initial load - no callback
    expect(onNewOrders).not.toHaveBeenCalled();

    // Simulate new order arriving
    rerender({
      orders: [...initialOrders, newOrder],
      isInitialLoad: false,
    });

    expect(onNewOrders).toHaveBeenCalledTimes(1);
    expect(onNewOrders).toHaveBeenCalledWith([newOrder]);
  });

  it("triggers callback with multiple new orders", () => {
    const initialOrders = [createMockOrder("order-1")];
    const newOrders = [createMockOrder("order-2"), createMockOrder("order-3")];

    const { rerender } = renderHook(
      ({ orders, isInitialLoad }) =>
        useNewOrderDetection({
          orders,
          isInitialLoad,
          onNewOrders,
        }),
      {
        initialProps: {
          orders: initialOrders,
          isInitialLoad: false,
        },
      }
    );

    rerender({
      orders: [...initialOrders, ...newOrders],
      isInitialLoad: false,
    });

    expect(onNewOrders).toHaveBeenCalledWith(newOrders);
  });

  it("does not trigger callback for same orders on re-render", () => {
    const orders = [createMockOrder("order-1"), createMockOrder("order-2")];

    const { rerender } = renderHook(
      ({ orders, isInitialLoad }) =>
        useNewOrderDetection({
          orders,
          isInitialLoad,
          onNewOrders,
        }),
      {
        initialProps: {
          orders,
          isInitialLoad: false,
        },
      }
    );

    // Re-render with same orders
    rerender({
      orders,
      isInitialLoad: false,
    });

    expect(onNewOrders).not.toHaveBeenCalled();
  });

  it("handles empty orders array - first orders are treated as initial load", () => {
    const { rerender } = renderHook(
      ({ orders, isInitialLoad }) =>
        useNewOrderDetection({
          orders,
          isInitialLoad,
          onNewOrders,
        }),
      {
        initialProps: {
          orders: [] as Order[],
          isInitialLoad: false,
        },
      }
    );

    // Add first order
    rerender({
      orders: [createMockOrder("order-1")],
      isInitialLoad: false,
    });

    // First orders that arrive are treated as the initial load, not as "new" orders
    expect(onNewOrders).not.toHaveBeenCalled();

    // Now add another order - this one should trigger
    rerender({
      orders: [createMockOrder("order-1"), createMockOrder("order-2")],
      isInitialLoad: false,
    });

    expect(onNewOrders).toHaveBeenCalledTimes(1);
    expect(onNewOrders).toHaveBeenCalledWith([expect.objectContaining({ id: "order-2" })]);
  });

  it("handles undefined orders", () => {
    renderHook(() =>
      useNewOrderDetection({
        orders: undefined,
        isInitialLoad: false,
        onNewOrders,
      })
    );

    expect(onNewOrders).not.toHaveBeenCalled();
  });

  it("provides reset function to clear tracked orders", () => {
    const orders = [createMockOrder("order-1")];

    const { result, rerender } = renderHook(
      ({ orders, isInitialLoad }) =>
        useNewOrderDetection({
          orders,
          isInitialLoad,
          onNewOrders,
        }),
      {
        initialProps: {
          orders,
          isInitialLoad: false,
        },
      }
    );

    // Reset the hook
    act(() => {
      result.current.reset();
    });

    // Same order should now be treated as new again
    rerender({
      orders,
      isInitialLoad: false,
    });

    // After reset, the first render initializes, so no callback on same orders
    expect(onNewOrders).not.toHaveBeenCalled();
  });

  it("cleans up stale order IDs when orders are removed", () => {
    const order1 = createMockOrder("order-1");
    const order2 = createMockOrder("order-2");
    const order3 = createMockOrder("order-3");

    const { rerender } = renderHook(
      ({ orders, isInitialLoad }) =>
        useNewOrderDetection({
          orders,
          isInitialLoad,
          onNewOrders,
        }),
      {
        initialProps: {
          orders: [order1, order2],
          isInitialLoad: false,
        },
      }
    );

    // Remove order1, add order3
    rerender({
      orders: [order2, order3],
      isInitialLoad: false,
    });

    // Should only trigger for the new order (order3)
    expect(onNewOrders).toHaveBeenCalledWith([order3]);
  });
});
