import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../stores/authStore';
import { useDishes, type CategoryFilter } from '../features/menu/hooks/useDishes';
import { DishCard } from '../features/menu/components/DishCard';
import { DishCardSkeleton } from '../features/menu/components/DishCardSkeleton';
import { CategoryFilters } from '../features/menu/components/CategoryFilters';
import { SearchBar } from '../features/menu/components/SearchBar';
import { DishDetailModal } from '../features/menu/components/DishDetailModal';
import { Hero } from '../features/menu/components/Hero';
import { OnboardingSteps } from '../features/menu/components/OnboardingSteps';
import { CartIcon } from '../features/cart/components/CartIcon';
import { useAddToCartAnimation } from '../features/cart/components/AddToCartAnimation';
import type { Dish } from '../features/menu/types';

export default function Home() {
  const { isAuthenticated, user, logout } = useAuthStore();
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDish, setSelectedDish] = useState<Dish | null>(null);
  const { cartIconRef, shouldPulseCart, triggerAnimation } = useAddToCartAnimation();

  const { data: dishes, isLoading, error } = useDishes(selectedCategory);

  const handleAddToCart = (buttonRect: DOMRect) => {
    if (cartIconRef.current) {
      const cartRect = cartIconRef.current.getBoundingClientRect();
      triggerAnimation({
        startX: buttonRect.left + buttonRect.width / 2 - 8, // Center of button, offset by element size
        startY: buttonRect.top + buttonRect.height / 2 - 8,
        endX: cartRect.left + cartRect.width / 2 - 8,
        endY: cartRect.top + cartRect.height / 2 - 8,
      });
    }
  };

  // Client-side search filtering for instant responsiveness
  const filteredDishes = useMemo(() => {
    if (!dishes) return [];
    if (!searchQuery.trim()) return dishes;

    const query = searchQuery.toLowerCase();
    return dishes.filter(
      (dish) =>
        dish.name.toLowerCase().includes(query) ||
        dish.description.toLowerCase().includes(query)
    );
  }, [dishes, searchQuery]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-primary">
            Asian Food
          </h1>
          <nav className="flex items-center gap-4">
            {isAuthenticated ? (
              <>
                <span className="text-gray-600">Hello, {user?.name}</span>
                <Link
                  to="/profile"
                  className="px-4 py-2 rounded-3xl border border-gray-300 hover:bg-gray-100 transition-all"
                >
                  Profile
                </Link>
                <button
                  onClick={logout}
                  className="px-4 py-2 rounded-3xl border border-gray-300 hover:bg-gray-100 transition-all"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-3xl border border-gray-300 hover:bg-gray-100 transition-all"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-3xl text-white font-medium transition-all hover:opacity-90 bg-primary"
                >
                  Register
                </Link>
              </>
            )}
            <CartIcon ref={cartIconRef} shouldPulse={shouldPulseCart} />
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <Hero
        onOrderClick={() => {
          document.getElementById('menu-section')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      {/* Onboarding Steps */}
      <OnboardingSteps />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-12">
        {/* Menu Grid */}
        <section id="menu-section">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">Our Menu</h3>

          {/* Category Filters */}
          <div className="mb-6">
            <CategoryFilters
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
            />
          </div>

          {/* Search Bar */}
          <div className="mb-8">
            <SearchBar
              onSearch={setSearchQuery}
            />
          </div>

          {/* Loading State */}
          {isLoading && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, index) => (
                <DishCardSkeleton key={index} />
              ))}
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="text-center py-12">
              <p className="text-red-500">Failed to load menu. Please try again later.</p>
            </div>
          )}

          {/* Dishes Grid with Animated Filtering */}
          {!isLoading && !error && filteredDishes.length > 0 && (
            <motion.div
              layout
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            >
              <AnimatePresence mode="popLayout">
                {filteredDishes.map((dish) => (
                  <motion.div
                    key={dish.id}
                    layout
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{
                      duration: 0.3,
                      type: "spring",
                      stiffness: 300,
                      damping: 25
                    }}
                  >
                    <DishCard
                      dish={dish}
                      onClick={dish.isAvailable ? () => setSelectedDish(dish) : undefined}
                      onAddToCart={handleAddToCart}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}

          {/* No Results State */}
          {!isLoading && !error && dishes && dishes.length > 0 && filteredDishes.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500">No dishes found matching your search.</p>
            </div>
          )}

          {/* Empty State (no dishes in category) */}
          {!isLoading && !error && dishes && dishes.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500">No dishes available in this category.</p>
            </div>
          )}
        </section>
      </main>

      {/* Dish Detail Modal */}
      <DishDetailModal
        dish={selectedDish}
        isOpen={selectedDish !== null}
        onClose={() => setSelectedDish(null)}
      />
    </div>
  );
}