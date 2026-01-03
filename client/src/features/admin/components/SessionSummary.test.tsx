import { render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SessionSummary } from "./SessionSummary";
import { adminOrdersApi } from "../../../lib/api";

vi.mock("../../../lib/api", () => ({
  adminOrdersApi: {
    getOrderSummary: vi.fn(),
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

describe("SessionSummary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("displays loading state initially", () => {
    mockedApi.getOrderSummary.mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );

    render(<SessionSummary />, { wrapper: createWrapper() });

    expect(screen.getByText("Session Summary")).toBeInTheDocument();
  });

  it("displays order count and revenue when data loads", async () => {
    mockedApi.getOrderSummary.mockResolvedValueOnce({
      success: true,
      data: {
        orderCount: 15,
        totalRevenue: 450.75,
      },
    });

    render(<SessionSummary />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText("15")).toBeInTheDocument();
    });

    expect(screen.getByText("$450.75")).toBeInTheDocument(); // Intl.NumberFormat includes $ prefix
    expect(screen.getByText("Orders Today")).toBeInTheDocument();
    expect(screen.getByText("Total Revenue")).toBeInTheDocument();
  });

  it("displays zero values when no orders exist", async () => {
    mockedApi.getOrderSummary.mockResolvedValueOnce({
      success: true,
      data: {
        orderCount: 0,
        totalRevenue: 0,
      },
    });

    render(<SessionSummary />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText("0")).toBeInTheDocument();
    });

    expect(screen.getByText("$0.00")).toBeInTheDocument();
  });

  it("displays error state when API fails", async () => {
    mockedApi.getOrderSummary.mockRejectedValueOnce(new Error("API Error"));

    render(<SessionSummary />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(
        screen.getByText("Failed to load summary")
      ).toBeInTheDocument();
    });
  });

  it("formats large revenue numbers correctly", async () => {
    mockedApi.getOrderSummary.mockResolvedValueOnce({
      success: true,
      data: {
        orderCount: 100,
        totalRevenue: 12345.67,
      },
    });

    render(<SessionSummary />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText("100")).toBeInTheDocument();
    });

    expect(screen.getByText("$12,345.67")).toBeInTheDocument(); // Now with thousand separator
  });
});
