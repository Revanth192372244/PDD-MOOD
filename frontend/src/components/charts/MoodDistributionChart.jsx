import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-xl bg-white border border-wellness-border shadow-lg px-3 py-2 text-xs">
      <p className="font-bold text-wellness-text">{d.label}</p>
      <p className="text-wellness-muted mt-0.5">
        {d.count} {d.count === 1 ? 'entry' : 'entries'} ({d.percentage}%)
      </p>
      <p className="text-wellness-muted">Avg intensity: {d.avg_intensity}/10</p>
    </div>
  );
}

export function MoodDistributionChart({ data = [], height = 250 }) {
  if (!data || data.length === 0) {
    return (
      <div
        style={{ height }}
        className="flex items-center justify-center rounded-2xl border border-dashed border-wellness-border bg-wellness-bg/50 text-sm text-wellness-muted"
      >
        Log moods to see your emotional distribution.
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row items-center gap-3 overflow-hidden">
      <div style={{ height }} className="w-full sm:w-[44%] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="count"
              nameKey="label"
              cx="50%"
              cy="50%"
              innerRadius={48}
              outerRadius={78}
              paddingAngle={3}
              stroke="#FFFFFF"
              strokeWidth={2}
              isAnimationActive={false}
            >
              {data.map((entry) => (
                <Cell key={entry.mood} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="w-full sm:w-[56%] space-y-1.5 max-h-[240px] overflow-y-auto pr-0.5">
        {data.map((item) => (
          <div
            key={item.mood}
            className="flex items-center justify-between gap-2 text-[11px] rounded-xl px-2.5 py-1.5 bg-wellness-bg/70"
          >
            <span className="inline-flex items-center gap-1.5 font-semibold text-wellness-text whitespace-nowrap">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: item.color }}
              />
              {item.label}
            </span>
            <span className="text-wellness-muted font-medium whitespace-nowrap shrink-0">
              {item.count} ({item.percentage}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
