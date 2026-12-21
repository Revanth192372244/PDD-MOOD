const BADGE_VARIANTS = {
  primary: 'bg-wellness-primarySoft text-wellness-primaryDark',
  secondary: 'bg-wellness-secondarySoft text-[#2F75B5]',
  accent: 'bg-wellness-accentSoft text-wellness-accentDark',
  neutral: 'bg-slate-100 text-slate-600',
  warning: 'bg-amber-50 text-amber-700',
  danger: 'bg-red-50 text-red-600',
};

export function Badge({ children, variant = 'primary', className = '', style }) {
  return (
    <span
      style={style}
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        style ? '' : BADGE_VARIANTS[variant] || BADGE_VARIANTS.primary
      } ${className}`}
    >
      {children}
    </span>
  );
}
