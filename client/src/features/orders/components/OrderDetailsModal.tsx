import { Fragment } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { useOrderDetails } from '../hooks/useOrderDetails';
import { StatusBadge } from './StatusBadge';
import type { OrderItem } from '../types';

interface OrderDetailsModalProps {
  isOpen: boolean;
  orderId: string | null;
  onClose: () => void;
}

function OrderItemRow({ item }: { item: OrderItem }) {
  const itemSubtotal = Number(item.price) * item.quantity;

  return (
    <div className="flex items-center gap-3 py-3 border-b border-gray-100 last:border-0">
      <img
        src={item.dish.image}
        alt={item.dish.name}
        className="w-12 h-12 rounded-full object-cover flex-shrink-0"
        onError={(e) => {
          (e.target as HTMLImageElement).src = '/placeholder-dish.jpg';
        }}
      />
      <div className="flex-1 min-w-0">
        <p className="font-medium text-gray-900 truncate">{item.dish.name}</p>
        {item.note && (
          <p className="text-sm text-gray-500 truncate">{item.note}</p>
        )}
      </div>
      <div className="text-right flex-shrink-0">
        <p className="text-sm text-gray-500">x{item.quantity}</p>
        <p className="font-medium text-gray-900">${itemSubtotal.toFixed(2)}</p>
      </div>
    </div>
  );
}

function StatusProgress({ status }: { status: 'PENDING' | 'ACCEPTED' }) {
  const steps = [
    { key: 'pending', label: 'Order Placed', completed: true },
    { key: 'accepted', label: 'Preparing', completed: status === 'ACCEPTED' },
    { key: 'completed', label: 'Ready', completed: false },
  ];

  return (
    <div data-testid="status-progress" className="mb-6 p-4 bg-amber-50 rounded-2xl">
      <p className="text-sm font-medium text-amber-800 mb-3">Order Status</p>
      <div className="flex items-center justify-between">
        {steps.map((step, index) => (
          <Fragment key={step.key}>
            <div className="flex flex-col items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  step.completed
                    ? 'bg-amber-500 text-white'
                    : 'bg-gray-200 text-gray-500'
                }`}
              >
                {index + 1}
              </div>
              <p className={`text-xs mt-1 ${step.completed ? 'text-amber-700' : 'text-gray-400'}`}>
                {step.label}
              </p>
            </div>
            {index < steps.length - 1 && (
              <div
                className={`flex-1 h-1 mx-2 rounded ${
                  steps[index + 1].completed ? 'bg-amber-500' : 'bg-gray-200'
                }`}
              />
            )}
          </Fragment>
        ))}
      </div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div data-testid="order-details-skeleton" className="p-6 animate-pulse">
      <div className="flex justify-between items-start mb-6">
        <div>
          <div className="h-5 w-24 bg-gray-200 rounded mb-2" />
          <div className="h-4 w-32 bg-gray-200 rounded" />
        </div>
        <div className="h-6 w-20 bg-gray-200 rounded-full" />
      </div>
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gray-200 rounded-full" />
            <div className="flex-1">
              <div className="h-4 w-24 bg-gray-200 rounded mb-1" />
              <div className="h-3 w-16 bg-gray-200 rounded" />
            </div>
            <div className="h-4 w-12 bg-gray-200 rounded" />
          </div>
        ))}
      </div>
      <div className="mt-6 pt-4 border-t">
        <div className="h-4 w-full bg-gray-200 rounded mb-2" />
        <div className="h-6 w-20 bg-gray-200 rounded ml-auto" />
      </div>
    </div>
  );
}

function ErrorState() {
  return (
    <div className="p-6 text-center">
      <div className="text-4xl mb-4">😕</div>
      <p className="text-red-600 font-medium">Failed to load order details</p>
      <p className="text-gray-500 text-sm mt-1">Please try again later</p>
    </div>
  );
}

export function OrderDetailsModal({ isOpen, orderId, onClose }: OrderDetailsModalProps) {
  const { order, isLoading, isError, isActive } = useOrderDetails(orderId);

  const shortId = order ? `#${order.id.substring(0, 8)}` : '';
  const fullId = order?.id || '';
  const formattedDate = order
    ? format(new Date(order.createdAt), 'MMM d, yyyy')
    : '';
  const formattedTime = order
    ? format(new Date(order.createdAt), 'h:mm a')
    : '';
  const totalPrice = order ? Number(order.totalPrice).toFixed(2) : '0.00';

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        {/* Backdrop */}
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm" />
        </Transition.Child>

        {/* Modal Container */}
        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel
                as={motion.div}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="w-full max-w-md transform overflow-hidden rounded-3xl bg-white shadow-xl transition-all"
              >
                <div>
                  {/* Header */}
                  <div className="bg-gray-50 px-6 py-4 flex items-start justify-between">
                    <div>
                      <Dialog.Title as="h3" className="text-lg font-semibold text-gray-900">
                        Order Receipt
                      </Dialog.Title>
                      {order && (
                        <p className="text-xs text-gray-500 mt-0.5">{fullId}</p>
                      )}
                    </div>
                    <button
                      onClick={onClose}
                      className="rounded-full p-2 hover:bg-gray-200 transition-colors"
                      aria-label="Close"
                    >
                      <XMarkIcon className="h-5 w-5 text-gray-600" />
                    </button>
                  </div>

                  {/* Content */}
                  {isLoading ? (
                    <LoadingSkeleton />
                  ) : isError ? (
                    <ErrorState />
                  ) : order ? (
                    <div className="p-6">
                      {/* Order Info */}
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <p className="font-mono text-sm text-gray-600">{shortId}</p>
                          <p className="text-sm text-gray-500">
                            {formattedDate} at {formattedTime}
                          </p>
                        </div>
                        <StatusBadge status={order.status} />
                      </div>

                      {/* Status Progress for Active Orders */}
                      {isActive && (order.status === 'PENDING' || order.status === 'ACCEPTED') && (
                        <StatusProgress status={order.status} />
                      )}

                      {/* Items */}
                      <div className="border-t border-b border-gray-100 py-2 mb-4">
                        <p className="text-sm font-medium text-gray-700 mb-2">Items</p>
                        {order.items.map((item) => (
                          <OrderItemRow key={item.id} item={item} />
                        ))}
                      </div>

                      {/* Delivery Address */}
                      <div className="mb-4">
                        <p className="text-sm font-medium text-gray-700 mb-1">Delivery Address</p>
                        <p className="text-sm text-gray-600">{order.deliveryAddress}</p>
                      </div>

                      {/* Total */}
                      <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                        <p className="text-lg font-semibold text-gray-900">Total</p>
                        <p className="text-xl font-bold" style={{ color: '#FFB800' }}>
                          ${totalPrice}
                        </p>
                      </div>
                    </div>
                  ) : null}
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}
