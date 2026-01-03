import { Dialog, DialogPanel, DialogTitle, Transition, TransitionChild } from '@headlessui/react';
import { Fragment } from 'react';
import { DishForm, type DishFormData } from './DishForm';
import type { Dish } from '../../menu/types';

interface EditDishModalProps {
  dish: Dish | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (data: DishFormData) => void;
  isLoading: boolean;
}

export function EditDishModal({ dish, isOpen, onClose, onUpdate, isLoading }: EditDishModalProps) {
  if (!dish) {
    return null;
  }

  const initialValues: DishFormData = {
    name: dish.name,
    description: dish.description,
    price: parseFloat(dish.price),
    category: dish.category,
    image: dish.image,
    isAvailable: dish.isAvailable,
  };

  return (
    <Transition show={isOpen} as={Fragment}>
      <Dialog onClose={onClose} className="relative z-50">
        {/* Backdrop */}
        <TransitionChild
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/30" aria-hidden="true" />
        </TransitionChild>

        {/* Full-screen container for centering */}
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <TransitionChild
            as={Fragment}
            enter="ease-out duration-300"
            enterFrom="opacity-0 scale-95"
            enterTo="opacity-100 scale-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100 scale-100"
            leaveTo="opacity-0 scale-95"
          >
            <DialogPanel className="w-full max-w-md transform overflow-hidden rounded-2xl bg-white p-6 shadow-xl transition-all">
              <DialogTitle className="text-lg font-semibold text-gray-900 mb-4">
                Edit Dish: {dish.name}
              </DialogTitle>

              <DishForm
                onSubmit={onUpdate}
                onCancel={onClose}
                isLoading={isLoading}
                initialValues={initialValues}
                submitLabel="Save Changes"
              />
            </DialogPanel>
          </TransitionChild>
        </div>
      </Dialog>
    </Transition>
  );
}
