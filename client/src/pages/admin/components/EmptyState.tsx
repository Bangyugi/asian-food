export function EmptyState() {
  return (
    <div className="text-center py-16">
      <div className="text-6xl mb-4">🍜</div>
      <h3 className="text-xl font-semibold text-gray-700 mb-2">
        Kitchen is all caught up!
      </h3>
      <p className="text-gray-500">
        No active orders at the moment. New orders will appear here
        automatically.
      </p>
    </div>
  );
}
