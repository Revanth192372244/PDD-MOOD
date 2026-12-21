import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { COLORS, RADIUS } from '../theme/theme';

function EmptyChartBox({ text, height = 160 }) {
  return (
    <View style={[styles.empty, { height }]}>
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

export function TrendAreaChart({
  data = [],
  dataKey = 'avg_score',
  maxValue = 5,
  color = COLORS.primary,
  height = 190,
}) {
  if (!data || data.length === 0) {
    return <EmptyChartBox text="No mood trend data for this range yet." height={height} />;
  }

  const width = 320;
  const padL = 24;
  const padR = 12;
  const padT = 14;
  const padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const coords = data.map((item, idx) => {
    const val = Number(item[dataKey] ?? 0);
    const x = data.length === 1 ? padL + plotW / 2 : padL + (idx / (data.length - 1)) * plotW;
    const y = padT + plotH - (Math.min(maxValue, Math.max(0, val)) / maxValue) * plotH;
    return { x, y, label: item.label, val };
  });

  const linePath = coords
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    coords.length === 1
      ? ''
      : `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(
          1
        )} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  const yTicks = [0, maxValue / 2, maxValue];
  const labelStep = Math.max(1, Math.ceil(coords.length / 5));

  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
      <Defs>
        <LinearGradient id={`areaGrad-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={color} stopOpacity="0.34" />
          <Stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </LinearGradient>
      </Defs>

      {yTicks.map((t) => {
        const y = padT + plotH - (t / maxValue) * plotH;
        return (
          <G key={String(t)}>
            <Line
              x1={padL}
              y1={y}
              x2={width - padR}
              y2={y}
              stroke="#ECEBF5"
              strokeDasharray="3,3"
            />
            <SvgText x={padL - 6} y={y + 3} fontSize="9" fill={COLORS.muted} textAnchor="end">
              {Number.isInteger(t) ? t : t.toFixed(1)}
            </SvgText>
          </G>
        );
      })}

      {areaPath ? <Path d={areaPath} fill={`url(#areaGrad-${dataKey})`} /> : null}
      {linePath ? (
        <Path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : null}

      {coords.map((p, idx) => (
        <G key={`${p.label}-${idx}`}>
          <Circle cx={p.x} cy={p.y} r="3.6" fill={color} stroke="#FFFFFF" strokeWidth="1.5" />
          {idx % labelStep === 0 || idx === coords.length - 1 ? (
            <SvgText
              x={p.x}
              y={height - 8}
              fontSize="8.5"
              fill={COLORS.muted}
              textAnchor="middle"
            >
              {p.label}
            </SvgText>
          ) : null}
        </G>
      ))}
    </Svg>
  );
}

export function DonutChart({ data = [] }) {
  if (!data || data.length === 0) {
    return <EmptyChartBox text="Log moods to see your emotional distribution." height={140} />;
  }

  const total = data.reduce((acc, item) => acc + item.count, 0) || 1;
  const size = 126;
  const radius = 44;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;
  let offsetAcc = 0;

  return (
    <View style={styles.donutWrap}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
          {data.map((item) => {
            const slice = (item.count / total) * circumference;
            const dashOffset = -offsetAcc;
            offsetAcc += slice;
            return (
              <Circle
                key={item.mood}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${Math.max(1, slice - 1.5)} ${circumference}`}
                strokeDashoffset={dashOffset}
              />
            );
          })}
        </G>
        <SvgText
          x={size / 2}
          y={size / 2 - 2}
          fontSize="16"
          fontWeight="800"
          fill={COLORS.text}
          textAnchor="middle"
        >
          {total}
        </SvgText>
        <SvgText
          x={size / 2}
          y={size / 2 + 12}
          fontSize="9"
          fill={COLORS.muted}
          textAnchor="middle"
        >
          logs
        </SvgText>
      </Svg>

      <View style={styles.legend}>
        {data.map((item) => (
          <View key={item.mood} style={styles.legendRow}>
            <View style={styles.legendLeft}>
              <View style={[styles.dot, { backgroundColor: item.color }]} />
              <Text style={styles.legendLabel} numberOfLines={1}>
                {item.label}
              </Text>
            </View>
            <Text style={styles.legendVal}>
              {item.count} ({item.percentage}%)
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function VerticalBarChart({
  data = [],
  labelKey = 'label',
  valueKey = 'avg_score',
  maxValue = 5,
  color = COLORS.primary,
  height = 175,
  emptyText = 'Not enough data yet.',
}) {
  const hasAny = data && data.some((d) => Number(d[valueKey] ?? 0) > 0);
  if (!hasAny) {
    return <EmptyChartBox text={emptyText} height={height} />;
  }

  const width = 320;
  const padL = 24;
  const padR = 10;
  const padT = 12;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxVal = maxValue || Math.max(...data.map((d) => Number(d[valueKey] ?? 0)), 1);
  const slotW = plotW / data.length;
  const barW = Math.min(26, slotW * 0.58);

  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
      {[0, maxVal / 2, maxVal].map((t) => {
        const y = padT + plotH - (t / maxVal) * plotH;
        return (
          <G key={String(t)}>
            <Line
              x1={padL}
              y1={y}
              x2={width - padR}
              y2={y}
              stroke="#ECEBF5"
              strokeDasharray="3,3"
            />
            <SvgText x={padL - 5} y={y + 3} fontSize="8.5" fill={COLORS.muted} textAnchor="end">
              {Number.isInteger(t) ? t : Math.round(t)}
            </SvgText>
          </G>
        );
      })}
      {data.map((item, idx) => {
        const val = Number(item[valueKey] ?? 0);
        const barH = Math.max(0, (val / maxVal) * plotH);
        const x = padL + idx * slotW + (slotW - barW) / 2;
        const y = padT + plotH - barH;
        const fill = item.color || color;
        const lbl = String(item[labelKey] || '').slice(0, 7);
        return (
          <G key={`${lbl}-${idx}`}>
            <Rect x={x} y={y} width={barW} height={barH} rx={5} fill={fill} />
            <SvgText
              x={padL + idx * slotW + slotW / 2}
              y={height - 9}
              fontSize="8"
              fill={COLORS.muted}
              textAnchor="middle"
            >
              {lbl}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}

export function HorizontalBarList({ data = [], labelKey = 'tag', valueKey = 'count', color = COLORS.secondary }) {
  if (!data || data.length === 0) {
    return <EmptyChartBox text="Add emotion tags to see top themes." height={120} />;
  }
  const maxVal = Math.max(...data.map((d) => Number(d[valueKey] ?? 0)), 1);
  return (
    <View style={{ gap: 8 }}>
      {data.map((item) => {
        const pct = Math.max(6, (Number(item[valueKey] ?? 0) / maxVal) * 100);
        return (
          <View key={item[labelKey]} style={styles.hRow}>
            <Text style={styles.hLabel} numberOfLines={1}>
              {item[labelKey]}
            </Text>
            <View style={styles.hTrack}>
              <View style={[styles.hFill, { width: `${pct}%`, backgroundColor: color }]} />
            </View>
            <Text style={styles.hVal}>
              {item[valueKey]}
              {item.percentage != null ? ` (${item.percentage}%)` : ''}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  emptyText: {
    fontSize: 12.5,
    color: COLORS.muted,
    textAlign: 'center',
    lineHeight: 18,
  },
  donutWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  legend: { flex: 1, gap: 5 },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.bg,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 6,
  },
  legendLeft: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { fontSize: 11, fontWeight: '700', color: COLORS.text, flexShrink: 1 },
  legendVal: { fontSize: 10.5, fontWeight: '600', color: COLORS.muted },
  hRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hLabel: { width: 80, fontSize: 12, fontWeight: '600', color: COLORS.text },
  hTrack: { flex: 1, height: 10, borderRadius: 5, backgroundColor: '#F0EFF8', overflow: 'hidden' },
  hFill: { height: 10, borderRadius: 5 },
  hVal: { width: 58, fontSize: 11, fontWeight: '600', color: COLORS.muted, textAlign: 'right' },
});
