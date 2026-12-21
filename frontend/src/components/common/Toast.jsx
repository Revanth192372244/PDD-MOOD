import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useToast } from '../../hooks/useToast';

const STYLES = {
  success: {
    icon: CheckCircle2,
    wrap: 'bg-white border-emerald-200',
    badge: 'bg-emerald-50 text-emerald-600',
  },
  error: {
    icon: XCircle,
    wrap: 'bg-white border-red-200',
    badge: 'bg-red-50 text-red-500',
  },
  warning: {
    icon: AlertTriangle,
    wrap: 'bg-white border-amber-200',
    badge: 'bg-amber-50 text-amber-600',
  },
  info: {
    icon: Info,
    wrap: 'bg-white border-wellness-border',
    badge: 'bg-wellness-primarySoft text-wellness-primary',
  },
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2.5 w-[calc(100%-2rem)] max-w-sm pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const cfg = STYLES[toast.type] || STYLES.info;
        const Icon = cfg.icon;
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl border p-3.5 shadow-lg animate-fade-up ${cfg.wrap}`}
            role="status"
          >
            <div className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 ${cfg.badge}`}>
              <Icon className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0">
              {toast.title && <p className="text-xs font-bold text-wellness-text">{toast.title}</p>}
              <p className="text-xs text-wellness-muted mt-0.5 leading-relaxed">{toast.message}</p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-wellness-muted hover:text-wellness-text rounded-lg p-1"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
