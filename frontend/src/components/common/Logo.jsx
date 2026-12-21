import { Link } from 'react-router-dom';

export function Logo({ to = '/', size = 'md', showTagline = false }) {
  const iconSize = size === 'sm' ? 'h-8 w-8 rounded-xl' : size === 'lg' ? 'h-11 w-11 rounded-2xl' : 'h-9 w-9 rounded-xl';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  const content = (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span className={`${iconSize} bg-wellness-gradient flex items-center justify-center shadow-soft shrink-0`}>
        <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none" aria-hidden="true">
          <path
            d="M5 17h5l3-7 5 12 3-6h6"
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-tight">
        <span className={`${textSize} font-bold tracking-tight text-wellness-text`}>
          Serene<span className="text-wellness-primary">Pulse</span>
        </span>
        {showTagline && (
          <span className="text-[11px] font-medium text-wellness-muted">Mood & Wellness</span>
        )}
      </span>
    </span>
  );

  if (!to) return content;
  return (
    <Link to={to} className="inline-flex items-center focus:outline-none">
      {content}
    </Link>
  );
}
