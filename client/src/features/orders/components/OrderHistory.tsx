import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { useOrders } from '../hooks/useOrders';
import { StatusBadge } from './StatusBadge';
import { OrderDetailsModal } from './OrderDetailsModal';
import type { CustomerOrder } from '../types';

interface OrderCardProps {
  order: CustomerOrder;
  onClick: () => void;
}

function OrderCard({ order, onClick }: OrderCardProps) {
  const shortId = `#${order.id.substring(0, 8)}`;
  const totalPrice = Number(order.totalPrice);
  const formattedDate = format(new Date(order.createdAt), 'MMM d, yyyy');

  return (
    <motion.div
      data-testid="order-card"
      role="button"
      tabIndex={0}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-3xl shadow-sm p-4 md:p-6 hover:shadow-md transition-shadow cursor-pointer"
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Order ID and Date */}
        <div className="flex items-center gap-4">
          <div>
            <p className="font-mono text-sm text-gray-600">{shortId}</p>
            <p className="text-xs text-gray-400">{formattedDate}</p>
          </div>
        </div>

        {/* Total Price */}
        <div className="sm:text-right">
          <p className="text-lg font-bold text-gray-900">
            ${totalPrice.toFixed(2)}
          </p>
        </div>

        {/* Status Badge */}
        <StatusBadge status={order.status} />
      </div>
    </motion.div>
  );
}

function OrderSkeleton() {
  return (
    <div
      data-testid="order-skeleton"
      className="bg-white rounded-3xl shadow-sm p-4 md:p-6 animate-pulse"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="h-4 w-20 bg-gray-200 rounded" />
          <div className="h-3 w-24 bg-gray-200 rounded" />
        </div>
        <div className="h-6 w-16 bg-gray-200 rounded" />
        <div className="h-6 w-20 bg-gray-200 rounded-full" />
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((i) => (
        <OrderSkeleton key={i} />
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-12 bg-white rounded-3xl">
      <div className="text-5xl mb-4">🍜</div>
      <h3 className="text-lg font-semibold text-gray-700 mb-2">
        You haven't placed any orders yet
      </h3>
      <p className="text-gray-500 mb-6">
        Discover our delicious menu and place your first order!
      </p>
      <Link
        to="/"
        className="inline-flex items-center px-6 py-3 rounded-3xl font-semibold text-white shadow-md hover:shadow-lg transition-all"
        style={{ backgroundColor: '#FFB800' }}
      >
        Browse Menu
      </Link>
    </div>
  );
}

function ErrorState() {
  return (
    <div className="bg-red-50 border border-red-200 rounded-3xl p-6 text-center">
      <p className="text-red-600 font-medium">
        Failed to load your orders. Please try again later.
      </p>
    </div>
  );
}

export function OrderHistory() {
  const { orders, isLoading, isError } = useOrders();
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const handleOrderClick = (orderId: string) => {
    setSelectedOrderId(orderId);
  };

  const handleCloseModal = () => {
    setSelectedOrderId(null);
  };

  if (isError) {
    return <ErrorState />;
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-gray-800">Order History</h2>

      {isLoading ? (
        <LoadingState />
      ) : orders && orders.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="space-y-4">
          {orders?.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onClick={() => handleOrderClick(order.id)}
            />
          ))}
        </div>
      )}

      <OrderDetailsModal
        isOpen={selectedOrderId !== null}
        orderId={selectedOrderId}
        onClose={handleCloseModal}
      />
    </div>
  );
}
