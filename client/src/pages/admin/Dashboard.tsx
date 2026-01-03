import { useState, useRef, useCallback, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { useAuthStore } from "../../stores/authStore";
import { adminOrdersApi } from "../../lib/api";
import { NotificationManager } from "../../features/admin/components/NotificationManager";
import { SessionSummary } from "../../features/admin/components/SessionSummary";
import { OrderHistory } from "../../features/admin/components/OrderHistory";
// [FIX] Import hook lắng nghe socket
import { useNewOrderDetection } from "../../features/admin/hooks/useNewOrderDetection";
import {
  OrderRow,
  EmptyState,
  LoadingState,
  ErrorState,
  type OrderWithItems,
} from "./components";

type TabType = "active" | "history";

// Polling interval in milliseconds (30 seconds)
const POLLING_INTERVAL = 30000;

export default function AdminDashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, logout } = useAuthStore();
  const [highlightedOrderId, setHighlightedOrderId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>("active");
  const orderRefs = useRef<Map<string, HTMLDivElement | null>>(new Map());

  // [FIX] Kích hoạt hook lắng nghe socket ngay khi Dashboard mount
  useNewOrderDetection();

  // Clear highlight after animation
  useEffect(() => {
    if (highlightedOrderId) {
      const timer = setTimeout(() => {
        setHighlightedOrderId(null);
      }, 3000); // Clear highlight after 3 seconds
      return () => clearTimeout(timer);
    }
  }, [highlightedOrderId]);

  // Handle clicking on a notification to scroll to and highlight the order
  const handleOrderNotificationClick = useCallback((orderId: string) => {
    setHighlightedOrderId(orderId);
    const orderElement = orderRefs.current.get(orderId);
    if (orderElement) {
      orderElement.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, []);

  const { data, isLoading, isError, error, refetch, dataUpdatedAt } = useQuery({
    queryKey: ["admin", "orders"],
    queryFn: adminOrdersApi.getActiveOrders,
    refetchInterval: POLLING_INTERVAL,
    select: (response) => {
      // Sort by createdAt descending (newest first)
      const orders = response.data || [];
      return orders.sort(
        (a: OrderWithItems, b: OrderWithItems) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    },
  });

  // Mutation for updating order status with optimistic updates
  const updateStatusMutation = useMutation({
    mutationFn: ({
      orderId,
      status,
    }: {
      orderId: string;
      status: "ACCEPTED" | "COMPLETED" | "CANCELLED";
    }) => adminOrdersApi.updateOrderStatus(orderId, status),
    onMutate: async ({ orderId, status }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["admin", "orders"] });

      // Snapshot the previous value
      const previousOrders = queryClient.getQueryData(["admin", "orders"]);

      // Optimistically update the order status
      queryClient.setQueryData(
        ["admin", "orders"],
        (old: { data: OrderWithItems[] } | undefined) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.map((order: OrderWithItems) =>
              order.id === orderId ? { ...order, status } : order
            ),
          };
        }
      );

      return { previousOrders };
    },
    onError: (_err, _variables, context) => {
      // Rollback on error
      if (context?.previousOrders) {
        queryClient.setQueryData(["admin", "orders"], context.previousOrders);
      }
    },
    onSettled: () => {
      // Refetch after mutation settles
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
    },
  });

  const handleUpdateStatus = (
    orderId: string,
    status: "ACCEPTED" | "COMPLETED" | "CANCELLED"
  ) => {
    updateStatusMutation.mutate({ orderId, status });
  };

  const orders = data || [];

  // Clean up stale order refs to prevent memory leaks
  useEffect(() => {
    const currentOrderIds = new Set(orders.map((o: OrderWithItems) => o.id));
    orderRefs.current.forEach((_, orderId) => {
      if (!currentOrderIds.has(orderId)) {
        orderRefs.current.delete(orderId);
      }
    });
  }, [orders]);

  const lastPolled = dataUpdatedAt
    ? formatDistanceToNow(new Date(dataUpdatedAt), { addSuffix: true })
    : null;

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-[#FEF9EF]">
      {/* Notification Manager for new order alerts */}
      <NotificationManager
        orders={orders}
        isLoading={isLoading}
        onOrderClick={handleOrderNotificationClick}
      />

      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "#FFB800" }}>
              Admin Dashboard
            </h1>
            <p className="text-sm text-gray-600">Welcome, {user?.name}</p>
          </div>
          <button
            onClick={handleLogout}
            className="px-4 py-2 rounded-3xl border border-gray-300 hover:bg-gray-100 transition-all"
          >
            Logout
          </button>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex space-x-8">
            <Link
              to="/admin/dashboard"
              className="px-3 py-4 text-sm font-medium text-yellow-600 border-b-2 border-yellow-500"
            >
              Orders
            </Link>
            <Link
              to="/admin/menu"
              className="px-3 py-4 text-sm font-medium text-gray-500 hover:text-gray-700 border-b-2 border-transparent hover:border-gray-300 transition-colors"
            >
              Menu
            </Link>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Session Summary */}
        <div className="mb-8">
          <SessionSummary />
        </div>

        {/* Tabs */}
        <div className="mb-6">
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab("active")}
              className={`px-6 py-3 font-medium text-sm transition-colors ${
                activeTab === "active"
                  ? "border-b-2 border-yellow-500 text-yellow-600"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Active Orders
              {orders.length > 0 && (
                <span className="ml-2 px-2 py-0.5 bg-yellow-100 text-yellow-800 rounded-full text-xs">
                  {orders.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab("history")}
              className={`px-6 py-3 font-medium text-sm transition-colors ${
                activeTab === "history"
                  ? "border-b-2 border-yellow-500 text-yellow-600"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              History
            </button>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === "active" ? (
          <>
            {/* Order Queue Header */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-800">Order Queue</h2>
              {lastPolled && (
                <p className="text-sm text-gray-500">Last updated: {lastPolled}</p>
              )}
            </div>

            {/* Order List */}
            <div className="space-y-4">
              {isLoading ? (
                <LoadingState />
              ) : isError ? (
                <ErrorState
                  message={error instanceof Error ? error.message : "Failed to load orders"}
                  onRetry={() => refetch()}
                />
              ) : orders.length === 0 ? (
                <EmptyState />
              ) : (
                orders.map((order: OrderWithItems) => (
                  <div
                    key={order.id}
                    ref={(el) => {
                      if (el) {
                        orderRefs.current.set(order.id, el);
                      }
                    }}
                  >
                    <OrderRow
                      order={order}
                      onUpdateStatus={handleUpdateStatus}
                      isUpdating={updateStatusMutation.isPending}
                      isHighlighted={highlightedOrderId === order.id}
                    />
                  </div>
                ))
              )}
            </div>

            {/* Stats Summary */}
            {orders.length > 0 && (
              <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white rounded-2xl p-6 text-center shadow-sm">
                  <p className="text-3xl font-bold" style={{ color: "#FFB800" }}>
                    {
                      orders.filter((o: OrderWithItems) => o.status === "PENDING")
                        .length
                    }
                  </p>
                  <p className="text-gray-600">Pending Orders</p>
                </div>
                <div className="bg-white rounded-2xl p-6 text-center shadow-sm">
                  <p className="text-3xl font-bold text-blue-600">
                    {
                      orders.filter((o: OrderWithItems) => o.status === "ACCEPTED")
                        .length
                    }
                  </p>
                  <p className="text-gray-600">In Progress</p>
                </div>
                <div className="bg-white rounded-2xl p-6 text-center shadow-sm">
                  <p className="text-3xl font-bold text-green-600">
                    {orders.length}
                  </p>
                  <p className="text-gray-600">Total Active</p>
                </div>
              </div>
            )}
          </>
        ) : (
          <OrderHistory />
        )}
      </main>
    </div>
  );
}