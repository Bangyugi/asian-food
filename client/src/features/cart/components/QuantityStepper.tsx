import { MinusIcon, PlusIcon } from '@heroicons/react/24/outline';

interface QuantityStepperProps {
  quantity: number;
  onIncrement: () => void;
  onDecrement: () => void;
  min?: number;
}

export function QuantityStepper({
  quantity,
  onIncrement,
  onDecrement,
  min = 1,
}: QuantityStepperProps) {
  const isAtMin = quantity <= min;

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={onDecrement}
        disabled={isAtMin}
        aria-label="Decrease quantity"
        className={`w-8 h-8 flex items-center justify-center rounded-full border transition-colors ${
          isAtMin
            ? 'border-gray-200 text-gray-300 cursor-not-allowed'
            : 'border-gray-300 text-gray-600 hover:border-gray-400 hover:text-gray-800'
        }`}
      >
        <MinusIcon className="w-4 h-4" />
      </button>
      <span className="w-8 text-center font-medium text-gray-900" aria-label="Quantity">
        {quantity}
      </span>
      <button
        onClick={onIncrement}
        aria-label="Increase quantity"
        className="w-8 h-8 flex items-center justify-center rounded-full border border-gray-300 text-gray-600 hover:border-gray-400 hover:text-gray-800 transition-colors"
      >
        <PlusIcon className="w-4 h-4" />
      </button>
    </div>
  );
}
