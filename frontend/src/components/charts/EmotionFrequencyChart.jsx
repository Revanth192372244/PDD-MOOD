import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export function EmotionFrequencyChart({ data = [], height = 260 }) {
  if (!data || data.length === 0) {
    return (
      <div
        style={{ height }}
        className="flex items-center justify-center rounded-2xl border border-dashed border-wellness-border bg-wellness-bg/50 text-sm text-wellness-muted"
      >
        Add emotion tags to mood entries to reveal frequent themes.
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 6, right: 16, left: 10, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#ECEBF5" horizontal={false} />
          <XAxis
            type="number"
            allowDecimals={false}
            tick={{ fontSize: 11, fill: '#666982' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="tag"
            width={96}
            interval={0}
            tick={{ fontSize: 11, fill: '#292A3A' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(value, _name, props) => [
              `${value} (${props.payload.percentage}%)`,
              'Occurrences',
            ]}
            contentStyle={{
              borderRadius: '12px',
              borderColor: '#E7E6F2',
              fontSize: '12px',
            }}
          />
          <Bar dataKey="count" fill="#83BDF2" radius={[0, 8, 8, 0]} barSize={18} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
