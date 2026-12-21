import React, { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { analyticsService } from '../api/analyticsService';
import { daysAgoISO, toISODateString } from '../utils/dateUtils';
import { extractErrorMessage } from '../utils/formatters';
import { COLORS, RADIUS } from '../theme/theme';
import { Card } from '../components/Card';
import {
  DonutChart,
  HorizontalBarList,
  TrendAreaChart,
  VerticalBarChart,
} from '../components/Charts';
import { EmptyState, LoadingView } from '../components/StatusViews';

const PRESETS = [
  { key: '7d', label: '7D', days: 6 },
  { key: '30d', label: '30D', days: 29 },
  { key: '90d', label: '90D', days: 89 },
  { key: 'all', label: 'All', days: null },
];

export function AnalyticsScreen() {
  const [preset, setPreset] = useState('30d');
  const [granularity, setGranularity] = useState('daily');
  const [metric, setMetric] = useState('avg_score');

  const [overview, setOverview] = useState(null);
  const [distribution, setDistribution] = useState([]);
  const [trends, setTrends] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAnalytics = useCallback(
    async ({ pull = false } = {}) => {
      if (pull) setRefreshing(true);
      const selected = PRESETS.find((p) => p.key === preset);
      const params =
        selected && selected.days !== null
          ? { start_date: daysAgoISO(selected.days), end_date: toISODateString(new Date()) }
          : {};
      try {
        const [ovRes, distRes, trRes] = await Promise.all([
          analyticsService.getOverview(params),
          analyticsService.getDistribution(params),
          analyticsService.getTrends(params),
        ]);
        setOverview(ovRes);
        setDistribution(distRes.items || []);
        setTrends(trRes);
      } catch (err) {
        Alert.alert('Could not load analytics', extractErrorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [preset]
  );

  useFocusEffect(
    useCallback(() => {
      loadAnalytics();
    }, [loadAnalytics])
  );

  const series = trends?.[granularity] || [];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadAnalytics({ pull: true })}
            tintColor={COLORS.primary}
          />
        }
      >
        <View>
          <Text style={styles.pageTitle}>Analytics</Text>
          <Text style={styles.pageSub}>Live insights calculated from MongoDB Atlas</Text>
        </View>

        {/* Range presets */}
        <View style={styles.presetRow}>
          {PRESETS.map((p) => {
            const active = preset === p.key;
            return (
              <Pressable
                key={p.key}
                onPress={() => {
                  setLoading(true);
                  setPreset(p.key);
                }}
                style={[styles.presetBtn, active && styles.presetBtnActive]}
              >
                <Text style={[styles.presetText, active && styles.presetTextActive]}>
                  {p.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {loading && !overview ? (
          <LoadingView label="Calculating mood analytics…" />
        ) : !overview || overview.total_moods === 0 ? (
          <EmptyState
            icon="bar-chart-outline"
            title="No mood data in this range"
            description="Record check-ins or switch to 'All' to explore your trends and patterns."
            actionTitle="Show All Time"
            onAction={() => setPreset('all')}
          />
        ) : (
          <View style={{ gap: 14 }}>
            {/* KPI Row */}
            <View style={styles.kpiGrid}>
              <Card style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>ENTRIES</Text>
                <Text style={styles.kpiVal}>{overview.total_moods}</Text>
                <Text style={styles.kpiSub}>
                  {overview.most_frequent_mood_label || '—'} most common
                </Text>
              </Card>
              <Card style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>AVG SCORE</Text>
                <Text style={styles.kpiVal}>
                  {overview.avg_mood_score != null ? `${overview.avg_mood_score}/5` : '—'}
                </Text>
                <Text style={styles.kpiSub}>
                  Intensity {overview.avg_intensity ?? '—'}/10
                </Text>
              </Card>
              <Card style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>SLEEP / STRESS</Text>
                <Text style={styles.kpiVal}>
                  {overview.avg_sleep_quality != null ? `${overview.avg_sleep_quality}` : '—'} /{' '}
                  {overview.avg_stress_level != null ? `${overview.avg_stress_level}` : '—'}
                </Text>
                <Text style={styles.kpiSub}>Out of 10</Text>
              </Card>
              <Card style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>STREAK</Text>
                <Text style={styles.kpiVal}>{overview.current_streak}d</Text>
                <Text style={styles.kpiSub}>Best {overview.longest_streak}d</Text>
              </Card>
            </View>

            {/* Trend Card */}
            <Card style={{ gap: 12 }}>
              <Text style={styles.sectionTitle}>Mood &amp; Intensity Trends</Text>
              <View style={styles.toggleRow}>
                <View style={styles.segment}>
                  {['daily', 'weekly', 'monthly'].map((g) => (
                    <Pressable
                      key={g}
                      onPress={() => setGranularity(g)}
                      style={[styles.segBtn, granularity === g && styles.segBtnActive]}
                    >
                      <Text style={[styles.segText, granularity === g && styles.segTextActive]}>
                        {g[0].toUpperCase() + g.slice(1)}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <View style={styles.segment}>
                  <Pressable
                    onPress={() => setMetric('avg_score')}
                    style={[styles.segBtn, metric === 'avg_score' && styles.segBtnActive]}
                  >
                    <Text style={[styles.segText, metric === 'avg_score' && styles.segTextActive]}>
                      Score
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setMetric('avg_intensity')}
                    style={[styles.segBtn, metric === 'avg_intensity' && styles.segBtnActive]}
                  >
                    <Text
                      style={[styles.segText, metric === 'avg_intensity' && styles.segTextActive]}
                    >
                      Intensity
                    </Text>
                  </Pressable>
                </View>
              </View>

              <TrendAreaChart
                data={series}
                dataKey={metric}
                maxValue={metric === 'avg_score' ? 5 : 10}
                color={metric === 'avg_score' ? COLORS.primary : '#5EC99A'}
                height={195}
              />
            </Card>

            {/* Distribution */}
            <Card style={{ gap: 12 }}>
              <Text style={styles.sectionTitle}>Mood Distribution</Text>
              <DonutChart data={distribution} />
            </Card>

            {/* Frequent emotions */}
            <Card style={{ gap: 12 }}>
              <Text style={styles.sectionTitle}>Most Frequent Emotions</Text>
              <HorizontalBarList data={(trends?.top_emotions || []).slice(0, 8)} />
            </Card>

            {/* Day of Week */}
            <Card style={{ gap: 12 }}>
              <Text style={styles.sectionTitle}>Patterns by Day of the Week</Text>
              <VerticalBarChart
                data={trends?.by_day_of_week || []}
                labelKey="day"
                valueKey="avg_score"
                maxValue={5}
                color={COLORS.primary}
                emptyText="Log across multiple days to see weekday patterns."
              />
            </Card>

            {/* Intensity Buckets */}
            <Card style={{ gap: 12 }}>
              <Text style={styles.sectionTitle}>Mood Intensity Buckets</Text>
              <VerticalBarChart
                data={trends?.intensity_buckets || []}
                labelKey="range"
                valueKey="count"
                maxValue={0}
                emptyText="No intensity records yet."
                height={165}
              />
            </Card>

            {/* Activity Correlations */}
            <Card style={{ gap: 12 }}>
              <Text style={styles.sectionTitle}>Activity &amp; Mood Correlations</Text>
              {trends?.has_sufficient_activity_data ? (
                <VerticalBarChart
                  data={(trends?.activity_correlations || []).slice(0, 7)}
                  labelKey="activity"
                  valueKey="avg_score"
                  maxValue={5}
                  color={COLORS.accent}
                  height={185}
                />
              ) : (
                <EmptyState
                  icon="walk-outline"
                  title="More activity data needed"
                  description="Tag activities on at least 3 mood entries across 2+ distinct activities to unlock correlations."
                />
              )}
            </Card>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  pageTitle: { fontSize: 24, fontWeight: '800', color: COLORS.text },
  pageSub: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  presetRow: { flexDirection: 'row', gap: 8 },
  presetBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  presetBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  presetText: { fontSize: 12.5, fontWeight: '700', color: COLORS.muted },
  presetTextActive: { color: COLORS.white },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { width: '48%', flexGrow: 1, padding: 13, gap: 3 },
  kpiLabel: { fontSize: 10, fontWeight: '700', color: COLORS.muted, letterSpacing: 0.4 },
  kpiVal: { fontSize: 19, fontWeight: '800', color: COLORS.text },
  kpiSub: { fontSize: 11.5, color: COLORS.muted },
  sectionTitle: { fontSize: 15.5, fontWeight: '800', color: COLORS.text },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  segment: {
    flexDirection: 'row',
    backgroundColor: COLORS.bg,
    borderRadius: 10,
    padding: 3,
    gap: 2,
  },
  segBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  segBtnActive: { backgroundColor: COLORS.white },
  segText: { fontSize: 11.5, fontWeight: '700', color: COLORS.muted },
  segTextActive: { color: COLORS.primaryDark },
});
