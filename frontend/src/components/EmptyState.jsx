function EmptyState({ icon = "🐾", title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white/70 px-6 py-12 text-center">
      <div
        aria-hidden="true"
        className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl"
      >
        {icon}
      </div>
      <h3 className="text-xl font-bold text-green-900">{title}</h3>
      {description && <p className="mt-2 max-w-md text-gray-600">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export default EmptyState;
