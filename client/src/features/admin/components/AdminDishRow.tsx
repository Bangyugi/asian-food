import type { Dish } from '../../menu/types';

interface AdminDishRowProps {
  dish: Dish;
  onEdit?: (dish: Dish) => void;
  onDelete?: (dish: Dish) => void;
  onToggleAvailability?: (id: string, isAvailable: boolean) => void;
  isToggling?: boolean;
}

export function AdminDishRow({ dish, onEdit, onDelete, onToggleAvailability, isToggling = false }: AdminDishRowProps) {
  const formattedPrice = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(parseFloat(dish.price));

  const handleEdit = () => {
    onEdit?.(dish);
  };

  const handleDelete = () => {
    onDelete?.(dish);
  };

  const handleToggle = () => {
    onToggleAvailability?.(dish.id, !dish.isAvailable);
  };

  return (
    <div className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow flex items-center gap-4">
      {/* Image Thumbnail */}
      <div className="flex-shrink-0">
        <img
          src={dish.image}
          alt={dish.name}
          className="w-16 h-16 rounded-lg object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).src = '/placeholder-dish.jpg';
          }}
        />
      </div>

      {/* Dish Info */}
      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-gray-900 truncate">{dish.name}</h3>
        <p className="text-lg font-bold" style={{ color: '#FFB800' }}>
          {formattedPrice}
        </p>
      </div>

      {/* Category Badge */}
      <div className="flex-shrink-0">
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
          {dish.category}
        </span>
      </div>

      {/* Availability Toggle */}
      <div className="flex-shrink-0 flex items-center gap-2">
        <button
          role="switch"
          aria-checked={dish.isAvailable}
          aria-label="Toggle availability"
          disabled={isToggling}
          onClick={handleToggle}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#FFB800] focus:ring-offset-2 ${
            dish.isAvailable ? 'bg-[#FFB800]' : 'bg-gray-200'
          } ${isToggling ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          {isToggling && (
            <span
              data-testid="toggle-loading"
              className="absolute inset-0 flex items-center justify-center"
            >
              <svg
                className="animate-spin h-4 w-4 text-white"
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
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
            </span>
          )}
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              dish.isAvailable ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
        <span className={`text-xs font-medium ${dish.isAvailable ? 'text-green-700' : 'text-red-700'}`}>
          {dish.isAvailable ? 'In Stock' : 'Out of Stock'}
        </span>
      </div>

      {/* Action Buttons */}
      <div className="flex-shrink-0 flex gap-2">
        <button
          onClick={handleEdit}
          className="px-3 py-1.5 text-sm font-medium text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
          aria-label="Edit"
        >
          Edit
        </button>
        <button
          onClick={handleDelete}
          className="px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          aria-label="Delete"
        >
          Delete
        </button>
      </div>
    </div>
  );
}
