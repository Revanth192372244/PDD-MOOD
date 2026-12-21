import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export function DayOfWeekChart({ data = [], height = 250 }) {
  const hasEntries = data.some((d) => d.count > 0);
  if (!hasEntries) {
    return (
      <div
        style={{ height }}
        className="flex items-center justify-center rounded-2xl border border-dashed border-wellness-border bg-wellness-bg/50 text-sm text-wellness-muted"
      >
        Log moods across a few days to see weekday patterns.
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#ECEBF5" vertical={false} />
          <XAxis
            dataKey="day"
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
              `${value}/5 (${props.payload.count} entries)`,
              'Avg Mood Score',
            ]}
            contentStyle={{
              borderRadius: '12px',
              borderColor: '#E7E6F2',
              fontSize: '12px',
            }}
          />
          <Bar dataKey="avg_score" fill="#8B7CF6" radius={[8, 8, 0, 0]} barSize={28} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
