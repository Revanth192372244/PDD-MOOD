import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BookOpen,
  CalendarHeart,
  Plus,
  RefreshCw,
  SmilePlus,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingSpinner,
} from '../../components/common';
import { StatCard } from '../../components/dashboard/StatCard';
import { StreakCard } from '../../components/dashboard/StreakCard';
import { InsightsPanel } from '../../components/dashboard/InsightsPanel';
import { QuickMoodWidget } from '../../components/dashboard/QuickMoodWidget';
import { MoodTrendChart } from '../../components/charts/MoodTrendChart';
import { MoodDistributionChart } from '../../components/charts/MoodDistributionChart';
import { MoodFormModal } from '../../components/mood/MoodFormModal';
import { JournalCard } from '../../components/journal/JournalCard';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { dashboardService } from '../../services/dashboardService';
import { moodService } from '../../services/moodService';
import { formatDateTime, getGreeting } from '../../utils/dateUtils';
import { extractErrorMessage } from '../../utils/formatters';
import { getMoodMeta } from '../../utils/moodConstants';

export function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [summary, setSummary] = useState(null);
  const [recentMoods, setRecentMoods] = useState([]);
  const [recentJournals, setRecentJournals] = useState([]);
  const [insightsData, setInsightsData] = useState({ insights: [], based_on_entries: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quickSaving, setQuickSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalSaving, setModalSaving] = useState(false);

  const loadDashboard = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const [sumRes, moodsRes, journalsRes, insightsRes] = await Promise.all([
        dashboardService.getSummary(),
        dashboardService.getRecentMoods(5),
        dashboardService.getRecentJournals(3),
        dashboardService.getInsights(),
      ]);
      setSummary(sumRes);
      setRecentMoods(moodsRes);
      setRecentJournals(journalsRes);
      setInsightsData(insightsRes);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load your dashboard right now.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleQuickLog = async (payload) => {
    setQuickSaving(true);
    try {
      const created = await moodService.createMood(payload);
      if (created.warning) {
        toast.info(created.warning, 'Additional check-in saved');
      } else {
        toast.success(`Logged "${created.mood_label}" (${created.intensity}/10).`, 'Check-in saved');
      }
      await loadDashboard({ silent: true });
      return true;
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not save your mood entry.'));
      return false;
    } finally {
      setQuickSaving(false);
    }
  };

  const handleFullLog = async (payload) => {
    setModalSaving(true);
    try {
      const created = await moodService.createMood(payload);
      toast.success(`Saved "${created.mood_label}" check-in.`, 'Mood logged');
      if (created.warning) toast.info(created.warning);
      setModalOpen(false);
      await loadDashboard({ silent: true });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not save your mood entry.'));
    } finally {
      setModalSaving(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading your wellness dashboard…" />;
  }

  if (error) {
    return (
      <Card className="text-center py-12 space-y-4">
        <p className="text-base font-bold text-wellness-text">Could not load dashboard</p>
        <p className="text-sm text-wellness-muted max-w-md mx-auto">{error}</p>
        <Button icon={RefreshCw} onClick={() => loadDashboard()}>
          Retry
        </Button>
      </Card>
    );
  }

  const todayMood = summary?.today_latest_mood;
  const todayMeta = todayMood ? getMoodMeta(todayMood.mood) : null;

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-wellness-text tracking-tight">
            {getGreeting(summary?.user_name || user?.name)}
          </h1>
          <p className="text-sm text-wellness-muted mt-1">
            Here is your emotional snapshot for {summary?.today_date || 'today'}.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link to="/journals">
            <Button variant="secondary" icon={BookOpen}>
              Write Journal
            </Button>
          </Link>
          <Button icon={Plus} onClick={() => setModalOpen(true)}>
            Detailed Check-In
          </Button>
        </div>
      </div>

      {/* Top KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card padding="p-5" className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-wellness-muted">
              Today&apos;s Mood
            </p>
            {todayMood ? (
              <>
                <p className="mt-2 text-xl font-extrabold text-wellness-text truncate">
                  {todayMeta.emoji} {todayMood.mood_label}
                </p>
                <p className="mt-1 text-xs text-wellness-muted">
                  Intensity {todayMood.intensity}/10 · {summary.today_mood_count} today
                </p>
              </>
            ) : (
              <>
                <p className="mt-2 text-lg font-bold text-wellness-muted">Not logged yet</p>
                <p className="mt-1 text-xs text-wellness-muted">Use quick check-in below</p>
              </>
            )}
          </div>
          <div
            className="h-12 w-12 rounded-2xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: todayMeta ? todayMeta.bg : '#F1EEFE' }}
          >
            <CalendarHeart className="h-5 w-5 text-wellness-primaryDark" aria-hidden="true" />
          </div>
        </Card>

        <StatCard
          label="Total Mood Logs"
          value={summary?.total_moods ?? 0}
          subtitle="All recorded check-ins"
          icon={SmilePlus}
          tone="primary"
        />

        <StatCard
          label="Weekly Avg Score"
          value={summary?.weekly_avg_score != null ? `${summary.weekly_avg_score}/5` : '—'}
          subtitle={
            summary?.weekly_avg_intensity != null
              ? `Avg intensity ${summary.weekly_avg_intensity}/10`
              : 'Log entries this week'
          }
          icon={Activity}
          tone="secondary"
        />

        <StatCard
          label="Journal Reflections"
          value={summary?.total_journals ?? 0}
          subtitle="Private entries saved"
          icon={BookOpen}
          tone="accent"
        />
      </div>

      {/* Quick Entry + Streak */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <QuickMoodWidget onQuickLog={handleQuickLog} loading={quickSaving} />
        </div>
        <StreakCard
          currentStreak={summary?.current_streak ?? 0}
          longestStreak={summary?.longest_streak ?? 0}
          loggedToday={(summary?.today_mood_count ?? 0) > 0}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-wellness-text">Weekly Mood Overview</h2>
              <p className="text-xs text-wellness-muted mt-0.5">
                Daily average mood score (1–5) over the last 7 days
              </p>
            </div>
            <Link
              to="/analytics"
              className="text-xs font-semibold text-wellness-primary hover:underline inline-flex items-center gap-1"
            >
              Full Analytics <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <MoodTrendChart data={summary?.weekly_overview || []} height={240} />
        </Card>

        <Card className="space-y-4">
          <div>
            <h2 className="text-base font-bold text-wellness-text">Mood Distribution</h2>
            <p className="text-xs text-wellness-muted mt-0.5">
              Share of each emotion across your recorded entries
            </p>
          </div>
          <MoodDistributionChart data={summary?.mood_distribution || []} height={240} />
        </Card>
      </div>

      {/* Insights + Recent History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5">
          <InsightsPanel
            insights={insightsData.insights}
            basedOnEntries={insightsData.based_on_entries}
          />
        </div>

        <div className="lg:col-span-7 space-y-6">
          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-wellness-text">Recent Mood History</h2>
              <Link
                to="/moods"
                className="text-xs font-semibold text-wellness-primary hover:underline inline-flex items-center gap-1"
              >
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {recentMoods.length === 0 ? (
              <EmptyState
                icon={SmilePlus}
                title="No mood entries yet"
                description="Use the quick check-in above to record how you are feeling today."
              />
            ) : (
              <div className="divide-y divide-wellness-border/60">
                {recentMoods.map((entry) => {
                  const meta = getMoodMeta(entry.mood);
                  return (
                    <div
                      key={entry.id}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="h-10 w-10 rounded-xl flex items-center justify-center text-lg shrink-0"
                          style={{ backgroundColor: meta.bg }}
                        >
                          {meta.emoji}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-wellness-text truncate">
                            {entry.mood_label}
                          </p>
                          <p className="text-xs text-wellness-muted truncate">
                            {entry.notes || formatDateTime(entry.recorded_at)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0 space-y-1">
                        <Badge style={{ backgroundColor: meta.bg, color: '#292A3A' }}>
                          {entry.intensity}/10
                        </Badge>
                        <p className="text-[11px] text-wellness-muted">
                          {formatDateTime(entry.recorded_at)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-base font-bold text-wellness-text">Recent Journal Entries</h2>
              <Link
                to="/journals"
                className="text-xs font-semibold text-wellness-primary hover:underline inline-flex items-center gap-1"
              >
                Open Journal <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {recentJournals.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="Your private journal is empty"
                description="Capture thoughts, gratitude, or reflections linked to your daily moods."
                action={
                  <Link to="/journals">
                    <Button size="sm" icon={Plus}>
                      Write First Entry
                    </Button>
                  </Link>
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-3.5">
                {recentJournals.map((entry) => (
                  <JournalCard key={entry.id} entry={entry} compact />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <MoodFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleFullLog}
        loading={modalSaving}
      />
    </div>
  );
}
