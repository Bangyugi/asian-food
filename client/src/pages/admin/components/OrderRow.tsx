import { useState, useEffect } from "react";
import { formatDistanceToNow } from "date-fns";
import type { Order, OrderStatus } from "types";

export interface OrderWithItems extends Order {
  items: {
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
  }[];
}

const statusColors: Record<OrderStatus, { bg: string; text: string }> = {
  PENDING: { bg: "bg-amber-100", text: "text-amber-800" },
  ACCEPTED: { bg: "bg-blue-100", text: "text-blue-800" },
  COMPLETED: { bg: "bg-green-100", text: "text-green-800" },
  CANCELLED: { bg: "bg-red-100", text: "text-red-800" },
};

const statusLabels: Record<OrderStatus, string> = {
  PENDING: "Pending",
  ACCEPTED: "Accepted",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

interface OrderRowProps {
  order: OrderWithItems;
  onUpdateStatus: (
    orderId: string,
    status: "ACCEPTED" | "COMPLETED" | "CANCELLED"
  ) => void;
  isUpdating: boolean;
  isHighlighted?: boolean;
}

export function OrderRow({
  order,
  onUpdateStatus,
  isUpdating,
  isHighlighted,
}: OrderRowProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const shortId = `#${order.id.substring(0, 8)}`;

  // Auto-expand when highlighted
  useEffect(() => {
    if (isHighlighted) {
      setIsExpanded(true);
    }
  }, [isHighlighted]);

  // Convert totalPrice to Number to handle string/decimal types from API
  const totalPrice = Number(order.totalPrice);
  const timeAgo = formatDistanceToNow(new Date(order.createdAt), {
    addSuffix: true,
  });
  const statusStyle = statusColors[order.status as OrderStatus];
  const statusLabel = statusLabels[order.status as OrderStatus];

  const handleRowClick = () => {
    setIsExpanded(!isExpanded);
  };

  const handleAcceptOrder = (e: React.MouseEvent) => {
    e.stopPropagation();
    onUpdateStatus(order.id, "ACCEPTED");
  };

  const handleCompleteOrder = (e: React.MouseEvent) => {
    e.stopPropagation();
    onUpdateStatus(order.id, "COMPLETED");
  };

  const handleCancelOrder = (e: React.MouseEvent) => {
    e.stopPropagation();
    onUpdateStatus(order.id, "CANCELLED");
  };

  return (
    <div
      className={`bg-white rounded-2xl shadow-sm hover:shadow-md transition-all overflow-hidden ${
        isHighlighted
          ? "ring-2 ring-yellow-400 ring-offset-2 animate-pulse"
          : ""
      }`}
    >
      {/* Collapsed Row - Clickable */}
      <div
        className="p-4 md:p-6 cursor-pointer"
        onClick={handleRowClick}
        role="button"
        tabIndex={0}
        aria-expanded={isExpanded}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleRowClick();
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
                {order.items.map((item) => (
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
                ))}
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

          {/* Action Buttons */}
          <div className="mt-6 flex flex-wrap gap-3 justify-end">
            {order.status === "PENDING" && (
              <button
                onClick={handleAcceptOrder}
                disabled={isUpdating}
                className="px-6 py-3 bg-yellow-500 hover:bg-yellow-600 text-gray-900 font-semibold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-w-[120px]"
              >
                {isUpdating ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg
                      className="animate-spin h-4 w-4"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                        fill="none"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Updating...
                  </span>
                ) : (
                  "Accept"
                )}
              </button>
            )}

            {order.status === "ACCEPTED" && (
              <button
                onClick={handleCompleteOrder}
                disabled={isUpdating}
                className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-w-[120px]"
              >
                {isUpdating ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg
                      className="animate-spin h-4 w-4"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                        fill="none"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Updating...
                  </span>
                ) : (
                  "Complete"
                )}
              </button>
            )}

            {(order.status === "PENDING" || order.status === "ACCEPTED") && (
              <button
                onClick={handleCancelOrder}
                disabled={isUpdating}
                className="px-6 py-3 border border-red-300 text-red-600 hover:bg-red-50 font-semibold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-w-[120px]"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
