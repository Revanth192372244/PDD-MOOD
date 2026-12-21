export function Card({ children, className = '', padding = 'p-5 sm:p-6', ...props }) {
  return (
    <div
      className={`rounded-2xl bg-white border border-wellness-border/80 shadow-card ${padding} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
