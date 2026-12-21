import { MOOD_OPTIONS } from '../../utils/moodConstants';

export function MoodPicker({ value, onChange, compact = false }) {
  return (
    <div
      className={`grid gap-2.5 ${
        compact ? 'grid-cols-2 sm:grid-cols-5' : 'grid-cols-2 sm:grid-cols-5'
      }`}
      role="radiogroup"
      aria-label="Select mood"
    >
      {MOOD_OPTIONS.map((option) => {
        const selected = value === option.key;
        return (
          <button
            key={option.key}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.key)}
            style={
              selected
                ? {
                    backgroundColor: option.bg,
                    borderColor: option.color,
                    boxShadow: `0 4px 14px -4px ${option.color}66`,
                  }
                : undefined
            }
            className={`flex flex-col items-center justify-center rounded-2xl border-2 transition-all duration-150 ${
              compact ? 'py-2.5 px-2' : 'py-3 px-2'
            } ${
              selected
                ? 'scale-[1.02]'
                : 'border-wellness-border/70 bg-white hover:bg-wellness-bg hover:border-wellness-primary/40'
            }`}
          >
            <span className={compact ? 'text-xl' : 'text-2xl'} aria-hidden="true">
              {option.emoji}
            </span>
            <span className="mt-1 text-xs font-semibold text-wellness-text text-center leading-tight">
              {option.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
