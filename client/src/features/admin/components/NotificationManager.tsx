import { useCallback, useEffect } from "react";
import toast, { Toaster } from "react-hot-toast";
import { useNewOrderDetection } from "../hooks/useNewOrderDetection";
import { useSoundPlayer } from "../../../hooks/useSoundPlayer";
import { OrderToast } from "./OrderToast";
import type { Order } from "types";

interface NotificationManagerProps {
  /** Current list of orders from the query */
  orders: Order[] | undefined;
  /** Whether the query is still in initial loading state */
  isLoading: boolean;
  /** Callback when an order notification is clicked */
  onOrderClick?: (orderId: string) => void;
}

/**
 * Manages new order notifications with visual toasts and audio alerts.
 * Must be mounted within the admin dashboard to detect new orders.
 */
export function NotificationManager({
  orders,
  isLoading,
  onOrderClick,
}: NotificationManagerProps) {
  const { playNotificationSound, enableSound, isEnabled } = useSoundPlayer();

  // Enable sound on first user interaction (only attach listeners if not yet enabled)
  useEffect(() => {
    if (isEnabled) return; // Already enabled, no need for listeners

    const handleInteraction = () => {
      enableSound();
    };

    // Listen for any user interaction to enable sound
    document.addEventListener("click", handleInteraction, { once: true });
    document.addEventListener("keydown", handleInteraction, { once: true });

    return () => {
      document.removeEventListener("click", handleInteraction);
      document.removeEventListener("keydown", handleInteraction);
    };
  }, [enableSound, isEnabled]);

  const handleNewOrders = useCallback(
    (newOrders: Order[]) => {
      // Play notification sound
      playNotificationSound();

      // Show toast for each new order
      newOrders.forEach((order) => {
        toast.custom(
          (t) => (
            <OrderToast
              order={order}
              onDismiss={() => toast.dismiss(t.id)}
              onClick={() => {
                toast.dismiss(t.id);
                onOrderClick?.(order.id);
              }}
            />
          ),
          {
            id: `new-order-${order.id}`,
            duration: 8000, // 8 seconds
            position: "top-right",
          }
        );
      });
    },
    [playNotificationSound, onOrderClick]
  );

  useNewOrderDetection({
    orders,
    isInitialLoad: isLoading,
    onNewOrders: handleNewOrders,
  });

  return (
    <Toaster
      position="top-right"
      containerClassName="!top-20" // Offset from header
      toastOptions={{
        // Default styling for any non-custom toasts
        className: "!bg-white !rounded-xl !shadow-lg",
      }}
    />
  );
}
