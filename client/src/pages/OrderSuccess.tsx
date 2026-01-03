import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

export default function OrderSuccess() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();

  const handleReturnToMenu = () => {
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#FEF9EF] flex items-center justify-center px-4">
      <motion.div
        data-testid="success-container"
        className="bg-white rounded-3xl shadow-lg p-8 max-w-md w-full text-center"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
      >
        {/* Success Icon */}
        <motion.div
          data-testid="success-icon"
          className="w-20 h-20 mx-auto mb-6 rounded-full bg-[#10B981]/10 flex items-center justify-center"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
        >
          <motion.svg
            className="w-10 h-10 text-[#10B981]"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: 0.4, duration: 0.5 }}
          >
            <motion.path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={3}
              d="M5 13l4 4L19 7"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 0.4, duration: 0.5 }}
            />
          </motion.svg>
        </motion.div>

        {/* Success Message */}
        <motion.h1
          className="text-2xl font-bold text-gray-900 mb-2"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          Order Placed Successfully!
        </motion.h1>

        {/* Order ID */}
        <motion.p
          className="text-gray-600 mb-4"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          Order ID: <span className="font-semibold text-gray-900">{orderId}</span>
        </motion.p>

        {/* Thank You Message */}
        <motion.div
          className="bg-[#FEF9EF] rounded-2xl p-4 mb-6"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <p className="text-gray-700">
            <span className="font-semibold">Thank you!</span> We've received your order and are starting to prepare it.
          </p>
          <p className="text-sm text-gray-500 mt-2">
            Mrs. Lan is checking your order now!
          </p>
        </motion.div>

        {/* Track Order Button */}
        <motion.button
          onClick={() => navigate(`/order-status/${orderId}`)}
          className="w-full py-4 px-6 rounded-2xl font-semibold text-white mb-3 transition-all duration-200 active:scale-95"
          style={{ backgroundColor: '#3B82F6' }}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          Track Order Status
        </motion.button>

        {/* Return to Menu Button */}
        <motion.button
          onClick={handleReturnToMenu}
          className="w-full py-4 px-6 rounded-2xl font-semibold text-black transition-all duration-200 active:scale-95"
          style={{ backgroundColor: '#FFB800' }}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          Return to Menu
        </motion.button>
      </motion.div>
    </div>
  );
}
