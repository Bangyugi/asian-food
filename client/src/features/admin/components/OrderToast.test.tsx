import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { OrderToast } from "./OrderToast";
import type { Order } from "types";

const createMockOrder = (overrides?: Partial<Order>): Order => ({
  id: "abc12345-6789-0123-4567-890123456789",
  customerId: "customer-1",
  customerName: "John Doe",
  customerPhone: "555-1234",
  deliveryAddress: "123 Main St",
  totalPrice: 25.99,
  status: "PENDING",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
});

describe("OrderToast", () => {
  it("renders order ID and customer name", () => {
    const order = createMockOrder();
    const onDismiss = vi.fn();
    const onClick = vi.fn();

    render(
      <OrderToast order={order} onDismiss={onDismiss} onClick={onClick} />
    );

    // Should show truncated order ID
    expect(screen.getByText("#abc12345")).toBeInTheDocument();
    expect(screen.getByText("John Doe")).toBeInTheDocument();
    expect(screen.getByText("New Order")).toBeInTheDocument();
  });

  it("calls onClick when toast is clicked", () => {
    const order = createMockOrder();
    const onDismiss = vi.fn();
    const onClick = vi.fn();

    render(
      <OrderToast order={order} onDismiss={onDismiss} onClick={onClick} />
    );

    fireEvent.click(screen.getByRole("alert"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("calls onDismiss when dismiss button is clicked", () => {
    const order = createMockOrder();
    const onDismiss = vi.fn();
    const onClick = vi.fn();

    render(
      <OrderToast order={order} onDismiss={onDismiss} onClick={onClick} />
    );

    fireEvent.click(screen.getByLabelText("Dismiss notification"));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    // onClick should not be called when dismiss is clicked
    expect(onClick).not.toHaveBeenCalled();
  });

  it("is accessible with proper ARIA attributes", () => {
    const order = createMockOrder();
    const onDismiss = vi.fn();
    const onClick = vi.fn();

    render(
      <OrderToast order={order} onDismiss={onDismiss} onClick={onClick} />
    );

    const alert = screen.getByRole("alert");
    expect(alert).toHaveAttribute("aria-live", "polite");
    expect(alert).toHaveAttribute("aria-atomic", "true");
  });

  it("handles keyboard navigation - Enter key", () => {
    const order = createMockOrder();
    const onDismiss = vi.fn();
    const onClick = vi.fn();

    render(
      <OrderToast order={order} onDismiss={onDismiss} onClick={onClick} />
    );

    const alert = screen.getByRole("alert");
    fireEvent.keyDown(alert, { key: "Enter" });
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("handles keyboard navigation - Space key", () => {
    const order = createMockOrder();
    const onDismiss = vi.fn();
    const onClick = vi.fn();

    render(
      <OrderToast order={order} onDismiss={onDismiss} onClick={onClick} />
    );

    const alert = screen.getByRole("alert");
    fireEvent.keyDown(alert, { key: " " });
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("shows click hint text", () => {
    const order = createMockOrder();
    const onDismiss = vi.fn();
    const onClick = vi.fn();

    render(
      <OrderToast order={order} onDismiss={onDismiss} onClick={onClick} />
    );

    expect(screen.getByText("Click to view order")).toBeInTheDocument();
  });
});
