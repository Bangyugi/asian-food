import { useQuery } from '@tanstack/react-query';
import { dishesApi } from '../../../lib/api';
import { AdminDishRow } from './AdminDishRow';
import type { Dish } from '../../menu/types';

function DishSkeleton() {
  return (
    <div
      data-testid="dish-skeleton"
      className="bg-white rounded-xl p-4 shadow-sm animate-pulse flex items-center gap-4"
    >
      <div className="w-16 h-16 bg-gray-200 rounded-lg" />
      <div className="flex-1 space-y-2">
        <div className="h-4 bg-gray-200 rounded w-1/3" />
        <div className="h-5 bg-gray-200 rounded w-1/4" />
      </div>
      <div className="h-6 bg-gray-200 rounded-full w-20" />
      <div className="h-6 bg-gray-200 rounded-full w-20" />
      <div className="flex gap-2">
        <div className="h-8 bg-gray-200 rounded w-12" />
        <div className="h-8 bg-gray-200 rounded w-14" />
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-16">
      <div className="text-6xl mb-4">🍽️</div>
      <h3 className="text-xl font-semibold text-gray-700 mb-2">
        No dishes found
      </h3>
      <p className="text-gray-500">
        Start adding dishes to your menu using the "Add New Dish" button above.
      </p>
    </div>
  );
}

function ErrorState() {
  return (
    <div className="text-center py-16">
      <div className="text-6xl mb-4">⚠️</div>
      <h3 className="text-xl font-semibold text-red-600 mb-2">
        Failed to load dishes
      </h3>
      <p className="text-gray-500">
        Please check your connection and try again.
      </p>
    </div>
  );
}

interface AdminDishListProps {
  onAddDish?: () => void;
  onEditDish?: (dish: Dish) => void;
  onDeleteDish?: (dish: Dish) => void;
  onToggleAvailability?: (id: string, isAvailable: boolean) => void;
  togglingDishId?: string | null;
}

export function AdminDishList({
  onAddDish,
  onEditDish,
  onDeleteDish,
  onToggleAvailability,
  togglingDishId,
}: AdminDishListProps) {
  const {
    data,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['dishes'],
    queryFn: () => dishesApi.getAll(),
  });

  // dishesApi.getAll returns the dishes array directly from response.data
  const dishes: Dish[] = Array.isArray(data) ? data : [];

  return (
    <div className="space-y-6">
      {/* Header with Add Button */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-800">Menu Items</h2>
        <button
          onClick={onAddDish}
          className="px-4 py-2 bg-[#FFB800] hover:bg-[#E5A600] text-white font-semibold rounded-xl transition-colors flex items-center gap-2"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4v16m8-8H4"
            />
          </svg>
          Add New Dish
        </button>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <DishSkeleton key={i} />
          ))}
        </div>
      )}

      {/* Error State */}
      {isError && <ErrorState />}

      {/* Empty State */}
      {!isLoading && !isError && dishes.length === 0 && <EmptyState />}

      {/* Dish List */}
      {!isLoading && !isError && dishes.length > 0 && (
        <div className="space-y-4">
          {dishes.map((dish) => (
            <AdminDishRow
              key={dish.id}
              dish={dish}
              onEdit={onEditDish}
              onDelete={onDeleteDish}
              onToggleAvailability={onToggleAvailability}
              isToggling={togglingDishId === dish.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}