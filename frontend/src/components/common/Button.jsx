import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-wellness-primary hover:bg-wellness-primaryDark text-white shadow-soft border border-transparent',
  secondary:
    'bg-white hover:bg-wellness-bg text-wellness-text border border-wellness-border shadow-sm',
  soft:
    'bg-wellness-primarySoft hover:bg-[#e5dffb] text-wellness-primaryDark border border-transparent',
  accent:
    'bg-wellness-accentSoft hover:bg-[#dcf4e8] text-wellness-accentDark border border-transparent',
  ghost:
    'bg-transparent hover:bg-wellness-primarySoft/60 text-wellness-muted hover:text-wellness-text border border-transparent',
  danger:
    'bg-red-500 hover:bg-red-600 text-white border border-transparent shadow-sm',
  dangerSoft:
    'bg-red-50 hover:bg-red-100 text-red-600 border border-red-100',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
  md: 'px-4 py-2.5 text-sm rounded-xl gap-2',
  lg: 'px-6 py-3 text-sm rounded-xl gap-2',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  loading = false,
  disabled = false,
  className = '',
  icon: Icon,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-semibold transition-all duration-150 disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.99] ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      ) : Icon ? (
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : null}
      {children}
    </button>
  );
}
