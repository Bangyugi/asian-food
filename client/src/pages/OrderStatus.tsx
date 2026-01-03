import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ordersApi } from '../lib/api';
import { socket } from '../lib/socket';

/**
 * Order status constants - replaces enum to satisfy 'erasableSyntaxOnly' constraint
 * Mirrors shared types/index.ts OrderStatus
 */
const OrderStatusEnum = {
  PENDING: 'PENDING',
  ACCEPTED: 'ACCEPTED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;

// Define type derived from the constants
type OrderStatusEnum = typeof OrderStatusEnum[keyof typeof OrderStatusEnum];

/**
 * Extended OrderItem with dish details (returned by getOrderById endpoint)
 * Extends shared OrderItem with nested dish information for display
 */
interface OrderItemWithDish {
  id: string;
  orderId: string;
  dishId: string;
  quantity: number;
  price: string | number;
  note: string | null;
  dish: {
    id: string;
    name: string;
    image: string;
  };
}

/**
 * Extended Order with dish details (returned by getOrderById endpoint)
 * Uses OrderStatusEnum for type safety
 */
interface OrderWithDish {
  id: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  totalPrice: string | number;
  status: OrderStatusEnum;
  paymentMethod: string;
  userId: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItemWithDish[];
}

interface OrderResponse {
  success: boolean;
  data: OrderWithDish;
}

const statusConfig: Record<OrderStatusEnum, { label: string; color: string; icon: string }> = {
  [OrderStatusEnum.PENDING]: {
    label: 'Pending',
    color: 'bg-[#F59E0B]',
    icon: '⏳',
  },
  [OrderStatusEnum.ACCEPTED]: {
    label: 'Accepted',
    color: 'bg-[#3B82F6]',
    icon: '👨‍🍳',
  },
  [OrderStatusEnum.COMPLETED]: {
    label: 'Completed',
    color: 'bg-[#10B981]',
    icon: '✅',
  },
  [OrderStatusEnum.CANCELLED]: {
    label: 'Cancelled',
    color: 'bg-gray-500',
    icon: '❌',
  },
};

export default function OrderStatus() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    data: orderResponse,
    isLoading,
    isError,
    dataUpdatedAt,
  } = useQuery<OrderResponse>({
    queryKey: ['order', orderId],
    queryFn: () => ordersApi.getById(orderId!),
    refetchInterval: 15000, // Poll every 15 seconds
    enabled: !!orderId,
  });

  // Listen for real-time status updates
  useEffect(() => {
    if (!orderId) return;

    const handleStatusUpdate = (updatedOrder: any) => {
      if (updatedOrder.id === orderId) {
        // 1. Optimistically update the cache for immediate UI feedback
        queryClient.setQueryData(['order', orderId], (oldData: OrderResponse | undefined) => {
          if (!oldData) return undefined;
          
          return {
            ...oldData,
            data: {
              ...oldData.data,
              status: updatedOrder.status,
              updatedAt: updatedOrder.updatedAt,
            }
          };
        });

        // 2. Invalidate to ensure full data consistency (e.g. if items changed)
        queryClient.invalidateQueries({ queryKey: ['order', orderId] });
      }
    };

    socket.on('order-status-updated', handleStatusUpdate);

    return () => {
      socket.off('order-status-updated', handleStatusUpdate);
    };
  }, [orderId, queryClient]);

  const handleReturnToMenu = () => {
    navigate('/');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FEF9EF] flex items-center justify-center">
        <motion.div
          className="text-gray-600 text-lg"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          Loading order status...
        </motion.div>
      </div>
    );
  }

  if (isError || !orderResponse?.data) {
    return (
      <div className="min-h-screen bg-[#FEF9EF] flex items-center justify-center px-4">
        <motion.div
          className="bg-white rounded-3xl shadow-lg p-8 max-w-md w-full text-center"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 flex items-center justify-center">
            <span className="text-3xl">❌</span>
          </div>
          <h1 className="text-xl font-bold text-gray-900 mb-2">Error Loading Order</h1>
          <p className="text-gray-600 mb-6">We couldn't find this order. Please check the order ID.</p>
          <button
            onClick={handleReturnToMenu}
            className="w-full py-3 px-6 rounded-2xl font-semibold text-black transition-all duration-200 active:scale-95"
            style={{ backgroundColor: '#FFB800' }}
          >
            Return to Menu
          </button>
        </motion.div>
      </div>
    );
  }

  const order = orderResponse.data;
  const status = statusConfig[order.status];
  const lastUpdatedTime = new Date(dataUpdatedAt).toLocaleTimeString();

  return (
    <div className="min-h-screen bg-[#FEF9EF] py-8 px-4">
      <motion.div
        className="max-w-md mx-auto"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        {/* Status Card */}
        <div className="bg-white rounded-3xl shadow-lg p-6 mb-4">
          {/* Order ID */}
          <motion.p
            className="text-sm text-gray-500 text-center mb-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
          >
            Order ID: <span className="font-mono font-semibold text-gray-700">{order.id}</span>
          </motion.p>

          {/* Status Badge */}
          <motion.div
            className="flex justify-center mb-6"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
          >
            <div
              data-testid="status-badge"
              role="status"
              aria-live="polite"
              aria-label={`Order status: ${status.label}`}
              className={`${status.color} px-6 py-3 rounded-full flex items-center gap-2 shadow-md`}
            >
              <span className="text-xl" aria-hidden="true">{status.icon}</span>
              <span className="text-white font-bold text-lg uppercase tracking-wide">
                {status.label}
              </span>
            </div>
          </motion.div>

          {/* Status Description */}
          <motion.p
            className="text-center text-gray-600 mb-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            {order.status === OrderStatusEnum.PENDING && 'Your order is being reviewed by the restaurant.'}
            {order.status === OrderStatusEnum.ACCEPTED && 'Great news! Your order is being prepared.'}
            {order.status === OrderStatusEnum.COMPLETED && 'Your order has been completed. Enjoy your meal!'}
            {order.status === OrderStatusEnum.CANCELLED && 'This order has been cancelled.'}
          </motion.p>

          {/* Last Updated */}
          <motion.p
            className="text-center text-xs text-gray-400"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            Last updated: {lastUpdatedTime}
          </motion.p>
        </div>

        {/* Order Items */}
        <motion.div
          className="bg-white rounded-3xl shadow-lg p-6 mb-4"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h2 className="font-bold text-gray-900 mb-4">Order Items</h2>
          <div className="space-y-3">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center gap-3">
                <img
                  src={item.dish.image}
                  alt={item.dish.name}
                  className="w-12 h-12 rounded-lg object-cover"
                />
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{item.dish.name}</p>
                  <p className="text-sm text-gray-500">Qty: {item.quantity}</p>
                </div>
                <p className="font-semibold text-gray-900">
                  ${(parseFloat(item.price as string) * item.quantity).toFixed(2)}
                </p>
              </div>
            ))}
          </div>

          {/* Total */}
          <div className="border-t border-gray-100 mt-4 pt-4 flex justify-between items-center">
            <span className="font-bold text-gray-900">Total</span>
            <span className="font-bold text-lg text-gray-900">
              ${parseFloat(order.totalPrice as string).toFixed(2)}
            </span>
          </div>
        </motion.div>

        {/* Delivery Info */}
        <motion.div
          className="bg-white rounded-3xl shadow-lg p-6 mb-4"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <h2 className="font-bold text-gray-900 mb-3">Delivery Details</h2>
          <div className="space-y-2 text-sm">
            <p className="text-gray-600">
              <span className="font-medium">Name:</span> {order.customerName}
            </p>
            <p className="text-gray-600">
              <span className="font-medium">Phone:</span> {order.customerPhone}
            </p>
            <p className="text-gray-600">
              <span className="font-medium">Address:</span> {order.deliveryAddress}
            </p>
          </div>
        </motion.div>

        {/* Return to Menu Button */}
        <motion.button
          onClick={handleReturnToMenu}
          className="w-full py-4 px-6 rounded-2xl font-semibold text-black transition-all duration-200 active:scale-95"
          style={{ backgroundColor: '#FFB800' }}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          Return to Menu
        </motion.button>
      </motion.div>
    </div>
  );
}