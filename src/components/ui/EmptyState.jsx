export default function EmptyState({
  icon = null,
  title,
  description,
  action = null,
  className = "",
}) {
  return (
    <div
      className={`editorial-card px-6 py-14 text-center flex flex-col items-center justify-center ${className}`}
    >
      {icon && (
        <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          {icon}
        </div>
      )}
      <h2 className="font-serif text-2xl font-semibold text-ink">{title}</h2>
      {description && (
        <p className="mt-2 max-w-md text-sm text-ink-secondary leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
