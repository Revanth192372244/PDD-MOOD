export function LoadingSpinner({ label = 'Loading…', fullScreen = false }) {
  const spinner = (
    <div className="flex flex-col items-center justify-center gap-3 py-10" role="status">
      <div className="relative h-10 w-10">
        <div className="absolute inset-0 rounded-full border-[3px] border-wellness-primarySoft" />
        <div className="absolute inset-0 rounded-full border-[3px] border-transparent border-t-wellness-primary animate-spin" />
      </div>
      {label && <p className="text-sm font-medium text-wellness-muted">{label}</p>}
    </div>
  );

  if (!fullScreen) return spinner;
  return (
    <div className="min-h-screen bg-wellness-hero flex items-center justify-center p-6">
      {spinner}
    </div>
  );
}
