import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export function ActivityCorrelationChart({ data = [], sufficient = false, height = 260 }) {
  if (!sufficient || !data || data.length === 0) {
    return (
      <div
        style={{ height }}
        className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-wellness-border bg-wellness-bg/50 px-6 text-center"
      >
        <p className="text-sm font-semibold text-wellness-text">More activity data needed</p>
        <p className="text-xs text-wellness-muted mt-1 max-w-sm">
          Attach activities (such as Exercise, Reading, or Meditation) to at least 3 mood entries across 2+ activities to unlock correlations.
        </p>
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#ECEBF5" vertical={false} />
          <XAxis
            dataKey="activity"
            tick={{ fontSize: 11, fill: '#666982' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[0, 5]}
            tick={{ fontSize: 11, fill: '#666982' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(value, _name, props) => [
              `${value}/5 · ${props.payload.dominant_mood_label} (${props.payload.count} logs)`,
              'Avg Mood Score',
            ]}
            contentStyle={{
              borderRadius: '12px',
              borderColor: '#E7E6F2',
              fontSize: '12px',
            }}
          />
          <Bar dataKey="avg_score" fill="#8ED6B5" radius={[8, 8, 0, 0]} barSize={28} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
