import { Card } from '../common';

const TONES = {
  primary: 'bg-wellness-primarySoft text-wellness-primaryDark',
  secondary: 'bg-wellness-secondarySoft text-[#2F75B5]',
  accent: 'bg-wellness-accentSoft text-wellness-accentDark',
  amber: 'bg-amber-50 text-amber-600',
};

export function StatCard({ label, value, subtitle, icon: Icon, tone = 'primary' }) {
  return (
    <Card padding="p-5" className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-wellness-muted">{label}</p>
        <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-wellness-text tracking-tight">
          {value}
        </p>
        {subtitle && <p className="mt-1 text-xs text-wellness-muted truncate">{subtitle}</p>}
      </div>
      {Icon && (
        <div
          className={`h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 ${
            TONES[tone] || TONES.primary
          }`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      )}
    </Card>
  );
}
