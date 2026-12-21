import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-xl bg-white border border-wellness-border shadow-lg px-3.5 py-2.5 text-xs space-y-1">
      <p className="font-bold text-wellness-text">{d.label}</p>
      <p className="text-wellness-primaryDark font-semibold">
        Mood Score: {d.avg_score}/5 ({d.dominant_mood_label})
      </p>
      <p className="text-wellness-muted">Avg Intensity: {d.avg_intensity}/10</p>
      {d.avg_stress != null && <p className="text-wellness-muted">Avg Stress: {d.avg_stress}/10</p>}
      {d.avg_sleep != null && <p className="text-wellness-muted">Avg Sleep: {d.avg_sleep}/10</p>}
      <p className="text-wellness-muted">
        {d.count} {d.count === 1 ? 'entry' : 'entries'}
      </p>
    </div>
  );
}

export function MoodTrendChart({ data = [], height = 260, dataKey = 'avg_score', color = '#8B7CF6' }) {
  if (!data || data.length === 0) {
    return (
      <div
        style={{ height }}
        className="flex items-center justify-center rounded-2xl border border-dashed border-wellness-border bg-wellness-bg/50 text-sm text-wellness-muted"
      >
        No mood trend data for this range yet.
      </div>
    );
  }

  const maxY = dataKey === 'avg_score' ? 5 : 10;

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id={`grad-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.32} />
              <stop offset="95%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#ECEBF5" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: '#666982' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[0, maxY]}
            tick={{ fontSize: 11, fill: '#666982' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomTooltip />} />
          <Area
            type="monotone"
            dataKey={dataKey}
            stroke={color}
            strokeWidth={2.5}
            fillOpacity={1}
            fill={`url(#grad-${dataKey})`}
            isAnimationActive={false}
            activeDot={{ r: 5, fill: color, stroke: '#FFFFFF', strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
