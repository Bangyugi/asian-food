import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { adminOrdersApi } from "../../../lib/api";
import type { OrderStatus } from "types";

interface OrderItem {
  id: string;
  orderId: string;
  dishId: string;
  quantity: number;
  price: number;
  note: string | null;
  dish: {
    id: string;
    name: string;
    image: string;
  };
}

interface HistoryOrder {
  id: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  totalPrice: number;
  status: OrderStatus;
  paymentMethod: string;
  userId: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}

const statusColors: Record<string, { bg: string; text: string }> = {
  COMPLETED: { bg: "bg-green-100", text: "text-green-800" },
  CANCELLED: { bg: "bg-red-100", text: "text-red-800" },
};

const statusLabels: Record<string, string> = {
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

function HistoryOrderRow({ order }: { order: HistoryOrder }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const shortId = `#${order.id.substring(0, 8)}`;
  const totalPrice = Number(order.totalPrice);
  const timeAgo = formatDistanceToNow(new Date(order.createdAt), {
    addSuffix: true,
  });
  const statusStyle = statusColors[order.status] || statusColors.COMPLETED;
  const statusLabel = statusLabels[order.status] || order.status;

  return (
    <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
      {/* Row Header */}
      <div
        className="p-4 md:p-6 cursor-pointer hover:bg-gray-50 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
        role="button"
        tabIndex={0}
        aria-expanded={isExpanded}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setIsExpanded(!isExpanded);
          }
        }}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Order ID and Time */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <svg
                className={`w-4 h-4 text-gray-400 transition-transform ${
                  isExpanded ? "rotate-90" : ""
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
              <div>
                <p className="font-mono text-sm text-gray-500">{shortId}</p>
                <p className="text-xs text-gray-400">{timeAgo}</p>
              </div>
            </div>
          </div>

          {/* Customer Info */}
          <div className="flex-1 md:text-center">
            <p className="font-medium text-gray-900">{order.customerName}</p>
            <p className="text-sm text-gray-500">{order.customerPhone}</p>
          </div>

          {/* Total Price */}
          <div className="md:text-right">
            <p className="text-lg font-bold text-gray-900">
              ${totalPrice.toFixed(2)}
            </p>
          </div>

          {/* Status Badge */}
          <div>
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${statusStyle.bg} ${statusStyle.text}`}
            >
              {statusLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Expanded Panel */}
      {isExpanded && (
        <div className="bg-gray-50 border-t border-gray-100 p-4 md:p-6">
          <div className="grid md:grid-cols-2 gap-6">
            {/* Order Items */}
            <div>
              <h4 className="font-semibold text-gray-700 mb-3">Order Items</h4>
              <div className="space-y-2">
                {order.items.length > 0 ? (
                  order.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between bg-white rounded-lg p-3"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={item.dish.image}
                          alt={item.dish.name}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                        <div>
                          <p className="font-medium text-gray-900">
                            {item.dish.name}
                          </p>
                          {item.note && (
                            <p className="text-xs text-gray-500 italic">
                              Note: {item.note}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-gray-900">
                          x{item.quantity}
                        </p>
                        <p className="text-sm text-gray-500">
                          ${Number(item.price).toFixed(2)}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 text-sm">No items</p>
                )}
              </div>
            </div>

            {/* Delivery Info */}
            <div>
              <h4 className="font-semibold text-gray-700 mb-3">
                Delivery Details
              </h4>
              <div className="bg-white rounded-lg p-4 space-y-3">
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide">
                    Customer
                  </p>
                  <p className="font-medium text-gray-900">
                    {order.customerName}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide">
                    Phone
                  </p>
                  <p className="font-medium text-gray-900">
                    {order.customerPhone}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide">
                    Address
                  </p>
                  <p className="font-medium text-gray-900">
                    {order.deliveryAddress}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function LoadingState() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="bg-white rounded-2xl shadow-sm p-6 animate-pulse"
        >
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <div className="h-4 w-20 bg-gray-200 rounded" />
              <div className="h-3 w-16 bg-gray-200 rounded" />
            </div>
            <div className="h-4 w-32 bg-gray-200 rounded" />
            <div className="h-6 w-16 bg-gray-200 rounded" />
            <div className="h-6 w-20 bg-gray-200 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-16">
      <div className="text-6xl mb-4">📜</div>
      <h3 className="text-xl font-semibold text-gray-700 mb-2">
        No order history yet
      </h3>
      <p className="text-gray-500">
        Completed and cancelled orders will appear here.
      </p>
    </div>
  );
}

export function OrderHistory() {
  const [page, setPage] = useState(1);
  const limit = 20;

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin", "orders", "history", page],
    queryFn: () => adminOrdersApi.getOrderHistory(page, limit),
  });

  const orders: HistoryOrder[] = data?.data || [];
  const pagination = data?.pagination || {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  };

  if (isError) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center">
        <p className="text-red-600 font-medium">
          Failed to load order history
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-800">Order History</h2>
        {pagination.totalPages > 1 && (
          <p className="text-sm text-gray-500">
            Page {pagination.page} of {pagination.totalPages}
          </p>
        )}
      </div>

      <div className="space-y-4">
        {isLoading ? (
          <LoadingState />
        ) : orders.length === 0 ? (
          <EmptyState />
        ) : (
          orders.map((order) => (
            <HistoryOrderRow key={order.id} order={order} />
          ))
        )}
      </div>

      {/* Pagination Controls */}
      {pagination.totalPages > 1 && (
        <div className="flex justify-center gap-4 mt-8">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <button
            onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
            disabled={page === pagination.totalPages}
            className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
