import { useEffect } from "react";
import { socket } from "../../../lib/socket";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

// Track processed IDs globally to handle component remounts or double-events
const processedOrderIds = new Set<string>();

export const useNewOrderDetection = () => {
  const queryClient = useQueryClient();

  useEffect(() => {
    const handleNewOrder = (data: any) => {
      // [FIX] Deduplication: Ignore if we've already processed this Order ID
      if (processedOrderIds.has(data.id)) return;
      
      // Mark as processed
      processedOrderIds.add(data.id);
      
      // Cleanup ID after 10 seconds to prevent memory leaks
      setTimeout(() => {
        processedOrderIds.delete(data.id);
      }, 10000);

      // 1. Update React Query Cache immediately
      queryClient.setQueryData(['admin', 'orders'], (old: any) => {
        if (!old || !old.data) return old;
        
        // Double-check: ensure it's not already in the list
        const exists = old.data.some((order: any) => order.id === data.id);
        if (exists) return old;

        return {
          ...old,
          data: [data, ...old.data] 
        };
      });

      // 2. Invalidate to ensure consistency
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
      
      // 3. Show Notification (Now guaranteed to run only once per order)
      toast.success(`New order received! #${data.id?.slice(-4) || 'Unknown'}`, {
        duration: 5000,
        position: 'top-right',
        icon: '🔔'
      });
      
      // Play sound
      // const audio = new Audio('/sounds/notification.mp3');
      // audio.play().catch(e => console.error('Audio play failed', e));
    };

    socket.on('new_order', handleNewOrder);

    return () => {
      socket.off('new_order', handleNewOrder);
    };
  }, [queryClient]);
};