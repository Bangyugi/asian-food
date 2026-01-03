import type { Order } from "types";

interface OrderToastProps {
  order: Order;
  onDismiss: () => void;
  onClick: () => void;
}

/**
 * Custom toast component for new order notifications.
 * Styled to match the "Clean & Airy" aesthetic with Golden-Yellow accent.
 * Screen-reader accessible with proper ARIA attributes.
 */
export function OrderToast({ order, onDismiss, onClick }: OrderToastProps) {
  const shortId = order.id.substring(0, 8);

  return (
    <div
      role="alert"
      aria-live="polite"
      aria-atomic="true"
      className="bg-white rounded-xl shadow-lg p-4 min-w-[280px] max-w-[360px] border-l-4 cursor-pointer hover:shadow-xl transition-shadow"
      style={{ borderLeftColor: "#FFB800" }}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      tabIndex={0}
    >
      <div className="flex items-start gap-3">
        {/* Bell icon */}
        <div
          className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center"
          style={{ backgroundColor: "#FFF8E1" }}
        >
          <svg
            className="w-5 h-5"
            style={{ color: "#FFB800" }}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
            />
          </svg>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900">
            New Order{" "}
            <span className="font-mono text-sm" style={{ color: "#FFB800" }}>
              #{shortId}
            </span>
          </p>
          <p className="text-sm text-gray-600 truncate">{order.customerName}</p>
          <p className="text-xs text-gray-400 mt-1">Click to view order</p>
        </div>

        {/* Dismiss button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDismiss();
          }}
          className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
          aria-label="Dismiss notification"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
