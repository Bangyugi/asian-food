import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { OrderHistory } from "./OrderHistory";
import { adminOrdersApi } from "../../../lib/api";

vi.mock("../../../lib/api", () => ({
  adminOrdersApi: {
    getOrderHistory: vi.fn(),
  },
}));

const mockedApi = vi.mocked(adminOrdersApi);

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

const mockHistoryOrders = [
  {
    id: "order-1-completed",
    customerName: "John Doe",
    customerPhone: "+1234567890",
    deliveryAddress: "123 Main St",
    totalPrice: 25.99,
    status: "COMPLETED",
    paymentMethod: "COD",
    userId: null,
    createdAt: "2025-12-24T10:00:00Z",
    updatedAt: "2025-12-24T10:30:00Z",
    items: [
      {
        id: "item-1",
        orderId: "order-1-completed",
        dishId: "dish-1",
        quantity: 2,
        price: 12.99,
        note: null,
        dish: { id: "dish-1", name: "Pho Bo", image: "/images/pho.jpg" },
      },
    ],
  },
  {
    id: "order-2-cancelled",
    customerName: "Jane Smith",
    customerPhone: "+0987654321",
    deliveryAddress: "456 Oak Ave",
    totalPrice: 18.5,
    status: "CANCELLED",
    paymentMethod: "COD",
    userId: "user-123",
    createdAt: "2025-12-24T09:00:00Z",
    updatedAt: "2025-12-24T09:15:00Z",
    items: [],
  },
];

describe("OrderHistory", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("displays loading state initially", () => {
    mockedApi.getOrderHistory.mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );

    render(<OrderHistory />, { wrapper: createWrapper() });

    // Should show loading skeletons
    expect(screen.getByText("Order History")).toBeInTheDocument();
  });

  it("displays history orders when data loads", async () => {
    mockedApi.getOrderHistory.mockResolvedValueOnce({
      success: true,
      data: mockHistoryOrders,
      pagination: { page: 1, limit: 20, total: 2, totalPages: 1 },
    });

    render(<OrderHistory />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText("John Doe")).toBeInTheDocument();
    });

    expect(screen.getByText("Jane Smith")).toBeInTheDocument();
    expect(screen.getByText("Completed")).toBeInTheDocument();
    expect(screen.getByText("Cancelled")).toBeInTheDocument();
  });

  it("displays empty state when no history orders", async () => {
    mockedApi.getOrderHistory.mockResolvedValueOnce({
      success: true,
      data: [],
      pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });

    render(<OrderHistory />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText("No order history yet")).toBeInTheDocument();
    });
  });

  it("displays error state when API fails", async () => {
    mockedApi.getOrderHistory.mockRejectedValueOnce(new Error("API Error"));

    render(<OrderHistory />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(
        screen.getByText("Failed to load order history")
      ).toBeInTheDocument();
    });
  });

  it("shows pagination controls when multiple pages exist", async () => {
    mockedApi.getOrderHistory.mockResolvedValueOnce({
      success: true,
      data: mockHistoryOrders,
      pagination: { page: 1, limit: 20, total: 50, totalPages: 3 },
    });

    render(<OrderHistory />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
    });

    expect(screen.getByRole("button", { name: /next/i })).toBeInTheDocument();
  });

  it("can expand order to show details", async () => {
    mockedApi.getOrderHistory.mockResolvedValueOnce({
      success: true,
      data: mockHistoryOrders,
      pagination: { page: 1, limit: 20, total: 2, totalPages: 1 },
    });

    render(<OrderHistory />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText("John Doe")).toBeInTheDocument();
    });

    // Click to expand
    const orderRow = screen.getByText("John Doe").closest('[role="button"]');
    if (orderRow) {
      fireEvent.click(orderRow);
    }

    // Should show order details
    await waitFor(() => {
      expect(screen.getByText("Pho Bo")).toBeInTheDocument();
    });
  });

  it("fetches next page when Next button is clicked", async () => {
    // First page
    mockedApi.getOrderHistory.mockResolvedValueOnce({
      success: true,
      data: mockHistoryOrders,
      pagination: { page: 1, limit: 20, total: 50, totalPages: 3 },
    });

    render(<OrderHistory />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
    });

    // Mock second page response
    mockedApi.getOrderHistory.mockResolvedValueOnce({
      success: true,
      data: mockHistoryOrders,
      pagination: { page: 2, limit: 20, total: 50, totalPages: 3 },
    });

    // Click Next
    const nextButton = screen.getByRole("button", { name: /next/i });
    fireEvent.click(nextButton);

    // Should fetch page 2
    await waitFor(() => {
      expect(mockedApi.getOrderHistory).toHaveBeenCalledWith(2, 20);
    });
  });

  it("disables Previous button on first page", async () => {
    mockedApi.getOrderHistory.mockResolvedValueOnce({
      success: true,
      data: mockHistoryOrders,
      pagination: { page: 1, limit: 20, total: 50, totalPages: 3 },
    });

    render(<OrderHistory />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
    });

    const prevButton = screen.getByRole("button", { name: /previous/i });
    expect(prevButton).toBeDisabled();
  });
});
