export function EmptyState({ icon: Icon, title, description, action, className = '' }) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-wellness-border bg-wellness-bg/60 px-6 py-10 ${className}`}
    >
      {Icon && (
        <div className="h-12 w-12 rounded-2xl bg-wellness-primarySoft text-wellness-primary flex items-center justify-center mb-3.5">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </div>
      )}
      <h3 className="text-base font-bold text-wellness-text">{title}</h3>
      {description && (
        <p className="text-sm text-wellness-muted mt-1.5 max-w-md leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
