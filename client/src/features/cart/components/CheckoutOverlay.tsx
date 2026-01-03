import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import axios from "axios";
import { useCartStore } from "../store/cartStore";
import { ordersApi, type CreateOrderInput } from "../../../lib/api";

interface CheckoutOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface FormData {
  name: string;
  phone: string;
  address: string;
}

interface FormErrors {
  name?: string;
  phone?: string;
  address?: string;
}

// Phone validation regex (9-12 digits, optional country code starting with non-zero)
// Aligned with backend validation in orders.service.ts
const PHONE_REGEX = /^(\+?[1-9]\d{0,2})?[0-9]{9,12}$/;

export function CheckoutOverlay({
  isOpen,
  onClose,
  onSuccess,
}: CheckoutOverlayProps) {
  const navigate = useNavigate();
  const { items, subtotal, clearCart } = useCartStore();
  const [formData, setFormData] = useState<FormData>({
    name: "",
    phone: "",
    address: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Name is required";
    }

    if (!formData.phone.trim()) {
      newErrors.phone = "Phone is required";
    } else if (!PHONE_REGEX.test(formData.phone.replace(/\s/g, ""))) {
      newErrors.phone = "Invalid phone format (9-12 digits, optional country code)";
    }

    if (!formData.address.trim()) {
      newErrors.address = "Delivery address is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange =
    (field: keyof FormData) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setFormData((prev) => ({ ...prev, [field]: e.target.value }));
      // Clear error when user starts typing
      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: undefined }));
      }
      setSubmitError(null);
    };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const orderData: CreateOrderInput = {
        customerName: formData.name.trim(),
        customerPhone: formData.phone.replace(/\s/g, ""),
        deliveryAddress: formData.address.trim(),
        totalPrice: subtotal,
        items: items.map((item) => ({
          dishId: item.dishId,
          quantity: item.quantity,
          price: parseFloat(item.dish.price),
          note: item.note,
        })),
      };

      const response = await ordersApi.create(orderData);
      const orderId = response.data.id;

      // Clear cart and transition to success
      clearCart();
      onClose();
      navigate(`/order-success/${orderId}`);
      onSuccess();
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.data?.message) {
        setSubmitError(error.response.data.message);
      } else {
        setSubmitError("Failed to place order. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onClose={onClose} className="relative z-50">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/30 transition-opacity duration-300 data-[closed]:opacity-0"
        aria-hidden="true"
      />

      {/* Modal container */}
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <DialogPanel
          transition
          className="w-full max-w-md rounded-3xl bg-[#FEF9EF] shadow-xl transition-all duration-300 data-[closed]:scale-95 data-[closed]:opacity-0"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
            <DialogTitle className="text-xl font-semibold text-gray-900">
              Checkout
            </DialogTitle>
            <button
              onClick={onClose}
              aria-label="Close checkout"
              className="p-2 -mr-2 text-gray-500 hover:text-gray-700 transition-colors rounded-full hover:bg-gray-100"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">
            {/* Order Summary */}
            <div className="bg-white rounded-2xl p-4 space-y-2">
              <h3 className="font-medium text-gray-900">Order Summary</h3>
              <div className="space-y-1 text-sm text-gray-600 max-h-32 overflow-y-auto">
                {items.map((item) => (
                  <div key={item.dishId} className="flex justify-between">
                    <span>
                      {item.dish.name} x{item.quantity}
                    </span>
                    <span>
                      $
                      {(parseFloat(item.dish.price) * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between pt-2 border-t border-gray-100 font-semibold text-gray-900">
                <span>Total</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
            </div>

            {/* Form Fields */}
            <div className="space-y-3">
              {/* Name */}
              <div>
                <label
                  htmlFor="name"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Name
                </label>
                <input
                  type="text"
                  id="name"
                  value={formData.name}
                  onChange={handleInputChange("name")}
                  placeholder="Your full name"
                  className={`w-full px-4 py-3 rounded-2xl border transition-colors focus:outline-none focus:ring-2 focus:ring-[#FFB800]/50 ${
                    errors.name
                      ? "border-red-500 bg-red-50"
                      : "border-gray-200 bg-white focus:border-[#FFB800]"
                  }`}
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-500">{errors.name}</p>
                )}
              </div>

              {/* Phone */}
              <div>
                <label
                  htmlFor="phone"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Phone
                </label>
                <input
                  type="tel"
                  id="phone"
                  value={formData.phone}
                  onChange={handleInputChange("phone")}
                  placeholder="Your phone number"
                  className={`w-full px-4 py-3 rounded-2xl border transition-colors focus:outline-none focus:ring-2 focus:ring-[#FFB800]/50 ${
                    errors.phone
                      ? "border-red-500 bg-red-50"
                      : "border-gray-200 bg-white focus:border-[#FFB800]"
                  }`}
                />
                {errors.phone && (
                  <p className="mt-1 text-sm text-red-500">{errors.phone}</p>
                )}
              </div>

              {/* Address */}
              <div>
                <label
                  htmlFor="address"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Delivery Address
                </label>
                <textarea
                  id="address"
                  value={formData.address}
                  onChange={handleInputChange("address")}
                  placeholder="Your delivery address"
                  rows={2}
                  className={`w-full px-4 py-3 rounded-2xl border transition-colors focus:outline-none focus:ring-2 focus:ring-[#FFB800]/50 resize-none ${
                    errors.address
                      ? "border-red-500 bg-red-50"
                      : "border-gray-200 bg-white focus:border-[#FFB800]"
                  }`}
                />
                {errors.address && (
                  <p className="mt-1 text-sm text-red-500">{errors.address}</p>
                )}
              </div>
            </div>

            {/* Submit Error */}
            {submitError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200">
                <p className="text-sm text-red-600">{submitError}</p>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting || items.length === 0}
              className="w-full py-4 px-6 rounded-2xl font-semibold text-black bg-primary hover:bg-primary/90 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <svg
                    className="animate-spin h-5 w-5"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Placing Order...
                </span>
              ) : (
                "Place Order"
              )}
            </button>
          </form>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
