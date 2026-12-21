import { useId } from 'react';

export function Input({
  label,
  error,
  hint,
  icon: Icon,
  id: customId,
  className = '',
  inputClassName = '',
  ...props
}) {
  const autoId = useId();
  const id = customId || autoId;

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-wellness-text">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon
            className="h-4 w-4 text-wellness-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
        )}
        <input
          id={id}
          className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-wellness-text placeholder:text-wellness-muted/60 transition-colors focus:border-wellness-primary focus:outline-none focus:ring-2 focus:ring-wellness-primary/15 ${
            Icon ? 'pl-10' : ''
          } ${
            error ? 'border-red-300 focus:border-red-400 focus:ring-red-100' : 'border-wellness-border'
          } ${inputClassName}`}
          aria-invalid={error ? 'true' : undefined}
          {...props}
        />
      </div>
      {error ? (
        <p className="text-xs font-medium text-red-500">{error}</p>
      ) : hint ? (
        <p className="text-xs text-wellness-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function Textarea({
  label,
  error,
  hint,
  id: customId,
  className = '',
  rows = 4,
  ...props
}) {
  const autoId = useId();
  const id = customId || autoId;

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-wellness-text">
          {label}
        </label>
      )}
      <textarea
        id={id}
        rows={rows}
        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-wellness-text placeholder:text-wellness-muted/60 transition-colors focus:border-wellness-primary focus:outline-none focus:ring-2 focus:ring-wellness-primary/15 resize-y ${
          error ? 'border-red-300 focus:border-red-400 focus:ring-red-100' : 'border-wellness-border'
        }`}
        aria-invalid={error ? 'true' : undefined}
        {...props}
      />
      {error ? (
        <p className="text-xs font-medium text-red-500">{error}</p>
      ) : hint ? (
        <p className="text-xs text-wellness-muted">{hint}</p>
      ) : null}
    </div>
  );
}
