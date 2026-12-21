import React, { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { dashboardService } from '../api/dashboardService';
import { moodService } from '../api/moodService';
import { getGreeting, formatDateTime } from '../utils/dateUtils';
import { extractErrorMessage } from '../utils/formatters';
import { getMoodMeta } from '../utils/moodConstants';
import { COLORS, RADIUS } from '../theme/theme';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { MoodPicker } from '../components/MoodPicker';
import { MoodFormModal } from '../components/MoodFormModal';
import { DonutChart, TrendAreaChart } from '../components/Charts';
import { EmptyState, LoadingView } from '../components/StatusViews';

export function DashboardScreen({ navigation }) {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [recentMoods, setRecentMoods] = useState([]);
  const [recentJournals, setRecentJournals] = useState([]);
  const [insightsData, setInsightsData] = useState({ insights: [], based_on_entries: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Quick check-in state
  const [quickMood, setQuickMood] = useState('happy');
  const [quickIntensity, setQuickIntensity] = useState(6);
  const [quickNote, setQuickNote] = useState('');
  const [quickSaving, setQuickSaving] = useState(false);

  // Detailed modal
  const [modalOpen, setModalOpen] = useState(false);
  const [modalSaving, setModalSaving] = useState(false);

  const loadData = useCallback(async ({ pull = false } = {}) => {
    if (pull) setRefreshing(true);
    try {
      const [sumRes, moodsRes, journalsRes, insightsRes] = await Promise.all([
        dashboardService.getSummary(),
        dashboardService.getRecentMoods(4),
        dashboardService.getRecentJournals(2),
        dashboardService.getInsights(),
      ]);
      setSummary(sumRes);
      setRecentMoods(moodsRes);
      setRecentJournals(journalsRes);
      setInsightsData(insightsRes);
    } catch (err) {
      Alert.alert('Could not load dashboard', extractErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleQuickLog = async () => {
    setQuickSaving(true);
    try {
      const created = await moodService.createMood({
        mood: quickMood,
        intensity: Math.round(quickIntensity),
        notes: quickNote.trim() || null,
        allow_multiple_today: true,
      });
      setQuickNote('');
      Alert.alert(
        'Mood Saved!',
        created.warning || `Logged "${created.mood_label}" (${created.intensity}/10).`
      );
      await loadData();
    } catch (err) {
      Alert.alert('Save failed', extractErrorMessage(err));
    } finally {
      setQuickSaving(false);
    }
  };

  const handleDetailedLog = async (payload) => {
    setModalSaving(true);
    try {
      const created = await moodService.createMood(payload);
      setModalOpen(false);
      Alert.alert('Mood Saved!', created.warning || `Logged "${created.mood_label}".`);
      await loadData();
    } catch (err) {
      Alert.alert('Save failed', extractErrorMessage(err));
    } finally {
      setModalSaving(false);
    }
  };

  if (loading && !summary) {
    return <LoadingView label="Loading your dashboard…" />;
  }

  const todayMood = summary?.today_latest_mood;
  const todayMeta = todayMood ? getMoodMeta(todayMood.mood) : null;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData({ pull: true })}
            tintColor={COLORS.primary}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>{getGreeting(summary?.user_name || user?.name)}</Text>
            <Text style={styles.dateText}>Snapshot for {summary?.today_date || 'today'}</Text>
          </View>
          <Button
            title="Check-In"
            icon="add"
            size="sm"
            onPress={() => setModalOpen(true)}
          />
        </View>

        {/* KPI Grid */}
        <View style={styles.kpiGrid}>
          <Card style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>TODAY&apos;S MOOD</Text>
            <Text style={styles.kpiValue} numberOfLines={1}>
              {todayMood ? `${todayMeta.emoji} ${todayMood.mood_label}` : 'Not yet'}
            </Text>
            <Text style={styles.kpiSub}>
              {todayMood ? `Intensity ${todayMood.intensity}/10` : 'Log below'}
            </Text>
          </Card>

          <Card style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>WEEKLY AVG</Text>
            <Text style={styles.kpiValue}>
              {summary?.weekly_avg_score != null ? `${summary.weekly_avg_score}/5` : '—'}
            </Text>
            <Text style={styles.kpiSub}>
              {summary?.weekly_avg_intensity != null
                ? `Intensity ${summary.weekly_avg_intensity}/10`
                : 'Log this week'}
            </Text>
          </Card>

          <Card style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>TOTAL MOODS</Text>
            <Text style={styles.kpiValue}>{summary?.total_moods ?? 0}</Text>
            <Text style={styles.kpiSub}>Synced with web</Text>
          </Card>

          <Card style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>JOURNALS</Text>
            <Text style={styles.kpiValue}>{summary?.total_journals ?? 0}</Text>
            <Text style={styles.kpiSub}>Private entries</Text>
          </Card>
        </View>

        {/* Streak Banner */}
        <LinearGradient
          colors={['#F1EEFE', '#ECF5FE', '#ECFAF3']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.streakCard}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.streakLabel}>TRACKING STREAK</Text>
            <Text style={styles.streakNum}>
              {summary?.current_streak ?? 0}{' '}
              <Text style={styles.streakUnit}>
                {summary?.current_streak === 1 ? 'day' : 'days'}
              </Text>
            </Text>
            <Text style={styles.streakSub}>
              Longest streak: {summary?.longest_streak ?? 0} days
            </Text>
          </View>
          <LinearGradient colors={['#8B7CF6', '#83BDF2', '#8ED6B5']} style={styles.streakIcon}>
            <Ionicons name="flame" size={26} color="#FFFFFF" />
          </LinearGradient>
        </LinearGradient>

        {/* Quick Mood Check-In */}
        <Card style={{ gap: 12 }}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Quick Mood Check-In</Text>
            <Badge label={`Intensity ${Math.round(quickIntensity)}/10`} />
          </View>
          <MoodPicker value={quickMood} onChange={setQuickMood} />
          <Slider
            minimumValue={1}
            maximumValue={10}
            step={1}
            value={quickIntensity}
            onValueChange={setQuickIntensity}
            minimumTrackTintColor={COLORS.primary}
            maximumTrackTintColor="#E5E3F3"
            thumbTintColor={COLORS.primary}
          />
          <View style={styles.quickRow}>
            <TextInput
              value={quickNote}
              onChangeText={setQuickNote}
              placeholder="Optional short note…"
              placeholderTextColor={COLORS.subtle}
              style={styles.quickInput}
            />
            <Button title="Save" icon="checkmark" size="sm" loading={quickSaving} onPress={handleQuickLog} />
          </View>
        </Card>

        {/* Weekly Trend */}
        <Card style={{ gap: 10 }}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Weekly Mood Overview</Text>
            <Pressable onPress={() => navigation.navigate('Analytics')}>
              <Text style={styles.seeAll}>Full Analytics →</Text>
            </Pressable>
          </View>
          <TrendAreaChart data={summary?.weekly_overview || []} height={180} />
        </Card>

        {/* Distribution */}
        <Card style={{ gap: 12 }}>
          <Text style={styles.sectionTitle}>Mood Distribution</Text>
          <DonutChart data={summary?.mood_distribution || []} />
        </Card>

        {/* Insights */}
        <Card style={{ gap: 10 }}>
          <Text style={styles.sectionTitle}>Wellness Insights</Text>
          {insightsData.insights.map((item) => (
            <View
              key={item.id}
              style={[
                styles.insightBox,
                item.tone === 'positive'
                  ? { backgroundColor: COLORS.accentSoft, borderColor: '#CBEEDA' }
                  : item.tone === 'gentle'
                  ? { backgroundColor: COLORS.primarySoft, borderColor: '#E1DCFB' }
                  : { backgroundColor: COLORS.secondarySoft, borderColor: '#CEE4FA' },
              ]}
            >
              <Text style={styles.insightTitle}>{item.title}</Text>
              <Text style={styles.insightDesc}>{item.description}</Text>
            </View>
          ))}
        </Card>

        {/* Recent Moods */}
        <Card style={{ gap: 10 }}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Recent Moods</Text>
            <Pressable onPress={() => navigation.navigate('Moods')}>
              <Text style={styles.seeAll}>View all →</Text>
            </Pressable>
          </View>
          {recentMoods.length === 0 ? (
            <EmptyState
              icon="happy-outline"
              title="No mood entries yet"
              description="Use Quick Check-In above to log your first feeling."
            />
          ) : (
            recentMoods.map((item) => {
              const meta = getMoodMeta(item.mood);
              return (
                <View key={item.id} style={styles.recentRow}>
                  <View style={[styles.emojiCircle, { backgroundColor: meta.bg }]}>
                    <Text style={{ fontSize: 18 }}>{meta.emoji}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.recentTitle}>{item.mood_label}</Text>
                    <Text style={styles.recentSub} numberOfLines={1}>
                      {item.notes || formatDateTime(item.recorded_at)}
                    </Text>
                  </View>
                  <Badge label={`${item.intensity}/10`} bgColor={meta.bg} textColor={COLORS.text} />
                </View>
              );
            })
          )}
        </Card>

        {/* Recent Journals */}
        <Card style={{ gap: 10 }}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Recent Journals</Text>
            <Pressable onPress={() => navigation.navigate('Journals')}>
              <Text style={styles.seeAll}>Open Journal →</Text>
            </Pressable>
          </View>
          {recentJournals.length === 0 ? (
            <EmptyState
              icon="book-outline"
              title="Journal is empty"
              description="Keep private reflections connected to your moods."
            />
          ) : (
            recentJournals.map((j) => (
              <View key={j.id} style={styles.journalMini}>
                <Text style={styles.recentTitle} numberOfLines={1}>
                  {j.title}
                </Text>
                <Text style={styles.recentSub} numberOfLines={2}>
                  {j.content}
                </Text>
                <Text style={styles.miniDate}>{formatDateTime(j.created_at)}</Text>
              </View>
            ))
          )}
        </Card>
      </ScrollView>

      <MoodFormModal
        visible={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleDetailedLog}
        loading={modalSaving}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  greeting: { fontSize: 23, fontWeight: '800', color: COLORS.text },
  dateText: { fontSize: 12.5, color: COLORS.muted, marginTop: 2 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { width: '48%', flexGrow: 1, padding: 14, gap: 4 },
  kpiLabel: { fontSize: 10.5, fontWeight: '700', color: COLORS.muted, letterSpacing: 0.4 },
  kpiValue: { fontSize: 19, fontWeight: '800', color: COLORS.text },
  kpiSub: { fontSize: 11.5, color: COLORS.muted },
  streakCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: '#E1DCFB',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  streakLabel: { fontSize: 10.5, fontWeight: '800', color: COLORS.primaryDark, letterSpacing: 0.6 },
  streakNum: { fontSize: 30, fontWeight: '800', color: COLORS.text, marginTop: 2 },
  streakUnit: { fontSize: 15, fontWeight: '600', color: COLORS.muted },
  streakSub: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  streakIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sectionTitle: { fontSize: 15.5, fontWeight: '800', color: COLORS.text },
  seeAll: { fontSize: 12.5, fontWeight: '700', color: COLORS.primary },
  quickRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  quickInput: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
    color: COLORS.text,
  },
  insightBox: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: 12,
    gap: 3,
  },
  insightTitle: { fontSize: 13.5, fontWeight: '700', color: COLORS.text },
  insightDesc: { fontSize: 12, color: COLORS.muted, lineHeight: 17 },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F0F8',
  },
  emojiCircle: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  recentSub: { fontSize: 12, color: COLORS.muted, marginTop: 1 },
  journalMini: {
    backgroundColor: COLORS.bg,
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 3,
  },
  miniDate: { fontSize: 11, color: COLORS.subtle, marginTop: 3 },
});
