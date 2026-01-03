export function DishCardSkeleton() {
  return (
    <div className="bg-white rounded-[24px] p-6 shadow-sm animate-pulse">
      <div className="flex flex-col items-center">
        {/* Circular placeholder matching DishCard image */}
        <div className="w-32 h-32 rounded-full bg-gray-200 mb-4" />

        {/* Name placeholder */}
        <div className="h-5 w-24 bg-gray-200 rounded mb-2" />

        {/* Price placeholder */}
        <div className="h-6 w-16 bg-gray-200 rounded" />
      </div>
    </div>
  );
}
