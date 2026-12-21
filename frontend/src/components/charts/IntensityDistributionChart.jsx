import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export function IntensityDistributionChart({ data = [], height = 220 }) {
  const hasAny = data.some((d) => d.count > 0);
  if (!hasAny) {
    return (
      <div
        style={{ height }}
        className="flex items-center justify-center rounded-2xl border border-dashed border-wellness-border bg-wellness-bg/50 text-sm text-wellness-muted"
      >
        No intensity records in this period yet.
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#ECEBF5" vertical={false} />
          <XAxis
            dataKey="range"
            tick={{ fontSize: 11, fill: '#666982' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: '#666982' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              borderRadius: '12px',
              borderColor: '#E7E6F2',
              fontSize: '12px',
            }}
          />
          <Bar dataKey="count" radius={[8, 8, 0, 0]} barSize={42} isAnimationActive={false}>
            {data.map((entry) => (
              <Cell key={entry.range} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
