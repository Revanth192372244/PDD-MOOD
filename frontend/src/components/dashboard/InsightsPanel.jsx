import { HeartHandshake, Sparkles, TrendingUp } from 'lucide-react';
import { Card } from '../common';

const TONE_STYLES = {
  positive: {
    bg: 'bg-wellness-accentSoft/80 border-wellness-accent/40',
    iconBg: 'bg-white text-wellness-accentDark',
    Icon: TrendingUp,
  },
  gentle: {
    bg: 'bg-wellness-primarySoft/70 border-wellness-primary/25',
    iconBg: 'bg-white text-wellness-primaryDark',
    Icon: HeartHandshake,
  },
  info: {
    bg: 'bg-wellness-secondarySoft/80 border-wellness-secondary/35',
    iconBg: 'bg-white text-[#2F75B5]',
    Icon: Sparkles,
  },
};

export function InsightsPanel({ insights = [], basedOnEntries = 0 }) {
  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-wellness-text">Wellness Insights</h2>
          <p className="text-xs text-wellness-muted mt-0.5">
            {basedOnEntries > 0
              ? `Calculated from your ${basedOnEntries} recorded mood ${
                  basedOnEntries === 1 ? 'entry' : 'entries'
                }`
              : 'Personalized from your recorded mood patterns'}
          </p>
        </div>
        <span className="h-9 w-9 rounded-xl bg-wellness-primarySoft text-wellness-primary flex items-center justify-center shrink-0">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>

      <div className="space-y-2.5">
        {insights.map((item) => {
          const style = TONE_STYLES[item.tone] || TONE_STYLES.info;
          const Icon = style.Icon;
          return (
            <div
              key={item.id}
              className={`rounded-2xl border p-3.5 flex items-start gap-3 ${style.bg}`}
            >
              <div className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${style.iconBg}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-wellness-text">{item.title}</p>
                <p className="text-xs text-wellness-muted mt-0.5 leading-relaxed">
                  {item.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
