import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast, { Toaster } from 'react-hot-toast';
import { useAuthStore } from '../../stores/authStore';
import { AdminDishList } from '../../features/admin/components/AdminDishList';
import { AddDishModal } from '../../features/admin/components/AddDishModal';
import { EditDishModal } from '../../features/admin/components/EditDishModal';
import { ConfirmDialog } from '../../features/admin/components/ConfirmDialog';
import { adminDishesApi } from '../../lib/api';
import type { DishFormData } from '../../features/admin/components/DishForm';
import type { Dish } from '../../features/menu/types';

export default function MenuManagement() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const queryClient = useQueryClient();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingDish, setEditingDish] = useState<Dish | null>(null);
  const [deletingDish, setDeletingDish] = useState<Dish | null>(null);
  const [togglingDishId, setTogglingDishId] = useState<string | null>(null);

  const addDishMutation = useMutation({
    mutationFn: (data: DishFormData) => adminDishesApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dishes'] });
      setIsAddModalOpen(false);
      toast.success('Dish added successfully');
    },
    onError: () => {
      toast.error('Failed to add dish. Please try again.');
    },
  });

  const updateDishMutation = useMutation({
    mutationFn: (data: DishFormData) => {
      if (!editingDish) throw new Error('No dish selected for editing');
      return adminDishesApi.update(editingDish.id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dishes'] });
      setEditingDish(null);
      toast.success('Dish updated successfully');
    },
    onError: () => {
      toast.error('Failed to update dish. Please try again.');
    },
  });

  const toggleAvailabilityMutation = useMutation({
    mutationFn: ({ id, isAvailable }: { id: string; isAvailable: boolean }) =>
      adminDishesApi.toggleAvailability(id, isAvailable),
    onMutate: ({ id }) => {
      setTogglingDishId(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dishes'] });
      toast.success('Availability updated');
    },
    onError: () => {
      toast.error('Failed to update availability. Please try again.');
    },
    onSettled: () => {
      setTogglingDishId(null);
    },
  });

  const deleteDishMutation = useMutation({
    mutationFn: (id: string) => adminDishesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dishes'] });
      setDeletingDish(null);
      toast.success('Dish deleted successfully');
    },
    onError: () => {
      toast.error('Failed to delete dish. Please try again.');
    },
  });

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleAddDish = () => {
    setIsAddModalOpen(true);
  };

  const handleAddDishSubmit = (data: DishFormData) => {
    addDishMutation.mutate(data);
  };

  const handleEditDish = (dish: Dish) => {
    setEditingDish(dish);
  };

  const handleUpdateDishSubmit = (data: DishFormData) => {
    updateDishMutation.mutate(data);
  };

  const handleDeleteDish = (dish: Dish) => {
    setDeletingDish(dish);
  };

  const handleConfirmDelete = () => {
    if (deletingDish) {
      deleteDishMutation.mutate(deletingDish.id);
    }
  };

  const handleToggleAvailability = (id: string, isAvailable: boolean) => {
    toggleAvailabilityMutation.mutate({ id, isAvailable });
  };

  return (
    <div className="min-h-screen bg-[#FEF9EF]">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: '#FFB800' }}>
              Menu Management
            </h1>
            <p className="text-sm text-gray-600">Welcome, {user?.name}</p>
          </div>
          <button
            onClick={handleLogout}
            className="px-4 py-2 rounded-3xl border border-gray-300 hover:bg-gray-100 transition-all"
          >
            Logout
          </button>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex space-x-8">
            <Link
              to="/admin/dashboard"
              className="px-3 py-4 text-sm font-medium text-gray-500 hover:text-gray-700 border-b-2 border-transparent hover:border-gray-300 transition-colors"
            >
              Orders
            </Link>
            <Link
              to="/admin/menu"
              className="px-3 py-4 text-sm font-medium text-yellow-600 border-b-2 border-yellow-500"
            >
              Menu
            </Link>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <AdminDishList
          onAddDish={handleAddDish}
          onEditDish={handleEditDish}
          onDeleteDish={handleDeleteDish}
          onToggleAvailability={handleToggleAvailability}
          togglingDishId={togglingDishId}
        />
      </main>

      {/* Add Dish Modal */}
      <AddDishModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddDishSubmit}
        isLoading={addDishMutation.isPending}
      />

      {/* Edit Dish Modal */}
      <EditDishModal
        dish={editingDish}
        isOpen={editingDish !== null}
        onClose={() => setEditingDish(null)}
        onUpdate={handleUpdateDishSubmit}
        isLoading={updateDishMutation.isPending}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={deletingDish !== null}
        onClose={() => setDeletingDish(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Dish"
        message={`Are you sure you want to delete ${deletingDish?.name ?? 'this dish'}? This action cannot be undone.`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        isLoading={deleteDishMutation.isPending}
        variant="danger"
      />

      {/* Toast Notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#333',
            color: '#fff',
          },
          success: {
            iconTheme: {
              primary: '#FFB800',
              secondary: '#fff',
            },
          },
        }}
      />
    </div>
  );
}
