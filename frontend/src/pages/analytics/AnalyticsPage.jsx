import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Flame,
  Moon,
  RefreshCw,
  SmilePlus,
  Zap,
} from 'lucide-react';
import { Button, Card, EmptyState, LoadingSpinner } from '../../components/common';
import { StatCard } from '../../components/dashboard/StatCard';
import { MoodTrendChart } from '../../components/charts/MoodTrendChart';
import { MoodDistributionChart } from '../../components/charts/MoodDistributionChart';
import { EmotionFrequencyChart } from '../../components/charts/EmotionFrequencyChart';
import { DayOfWeekChart } from '../../components/charts/DayOfWeekChart';
import { ActivityCorrelationChart } from '../../components/charts/ActivityCorrelationChart';
import { IntensityDistributionChart } from '../../components/charts/IntensityDistributionChart';
import { analyticsService } from '../../services/analyticsService';
import { daysAgoISO, toISODateString } from '../../utils/dateUtils';
import { extractErrorMessage } from '../../utils/formatters';

const PRESETS = [
  { key: '7d', label: 'Last 7 days', days: 6 },
  { key: '30d', label: 'Last 30 days', days: 29 },
  { key: '90d', label: 'Last 90 days', days: 89 },
  { key: 'all', label: 'All time', days: null },
];

export function AnalyticsPage() {
  const [activePreset, setActivePreset] = useState('30d');
  const [startDate, setStartDate] = useState(daysAgoISO(29));
  const [endDate, setEndDate] = useState(toISODateString(new Date()));
  const [granularity, setGranularity] = useState('daily');
  const [metric, setMetric] = useState('avg_score');

  const [overview, setOverview] = useState(null);
  const [distribution, setDistribution] = useState([]);
  const [trends, setTrends] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    const params = {
      start_date: startDate || undefined,
      end_date: endDate || undefined,
    };
    try {
      const [overviewRes, distRes, trendsRes] = await Promise.all([
        analyticsService.getOverview(params),
        analyticsService.getDistribution(params),
        analyticsService.getTrends(params),
      ]);
      setOverview(overviewRes);
      setDistribution(distRes.items || []);
      setTrends(trendsRes);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load analytics data.'));
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const applyPreset = (preset) => {
    setActivePreset(preset.key);
    if (preset.days === null) {
      setStartDate('');
      setEndDate('');
    } else {
      setStartDate(daysAgoISO(preset.days));
      setEndDate(toISODateString(new Date()));
    }
  };

  const trendSeries = trends?.[granularity] || [];

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-wellness-text tracking-tight">
            Mood Analytics
          </h1>
          <p className="text-sm text-wellness-muted mt-1">
            Interactive visualizations computed strictly from your MongoDB mood records.
          </p>
        </div>
        <Button variant="secondary" icon={RefreshCw} onClick={loadAnalytics}>
          Refresh
        </Button>
      </div>

      {/* Date Range Controls */}
      <Card padding="p-4 sm:p-5" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.key}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  activePreset === preset.key
                    ? 'bg-wellness-primary text-white shadow-sm'
                    : 'bg-wellness-bg text-wellness-muted hover:text-wellness-text'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={startDate}
              aria-label="Start date"
              onChange={(e) => {
                setActivePreset('custom');
                setStartDate(e.target.value);
              }}
              className="rounded-xl border border-wellness-border bg-white px-3 py-1.5 text-xs focus:border-wellness-primary focus:outline-none"
            />
            <span className="text-xs text-wellness-muted">to</span>
            <input
              type="date"
              value={endDate}
              aria-label="End date"
              onChange={(e) => {
                setActivePreset('custom');
                setEndDate(e.target.value);
              }}
              className="rounded-xl border border-wellness-border bg-white px-3 py-1.5 text-xs focus:border-wellness-primary focus:outline-none"
            />
          </div>
        </div>
      </Card>

      {loading ? (
        <LoadingSpinner label="Calculating your emotional analytics…" />
      ) : error ? (
        <Card className="text-center py-10 space-y-3">
          <p className="text-sm font-semibold text-red-600">{error}</p>
          <Button variant="secondary" onClick={loadAnalytics}>
            Try again
          </Button>
        </Card>
      ) : !overview || overview.total_moods === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No mood data in this date range"
          description="Record a few mood check-ins or expand your date range to explore trends, emotion frequencies, and activity correlations."
          action={
            <Button variant="secondary" onClick={() => applyPreset(PRESETS[3])}>
              Show All Time
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Overview Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              label="Total Entries"
              value={overview.total_moods}
              subtitle={
                overview.most_frequent_mood_label
                  ? `Top mood: ${overview.most_frequent_mood_label}`
                  : 'No dominant mood yet'
              }
              icon={SmilePlus}
              tone="primary"
            />
            <StatCard
              label="Avg Mood & Intensity"
              value={overview.avg_mood_score != null ? `${overview.avg_mood_score}/5` : '—'}
              subtitle={
                overview.avg_intensity != null
                  ? `Intensity ${overview.avg_intensity}/10`
                  : undefined
              }
              icon={Activity}
              tone="secondary"
            />
            <StatCard
              label="Sleep & Stress"
              value={overview.avg_sleep_quality != null ? `${overview.avg_sleep_quality}/10` : '—'}
              subtitle={
                overview.avg_stress_level != null
                  ? `Avg stress ${overview.avg_stress_level}/10`
                  : 'Add stress ratings to compare'
              }
              icon={overview.avg_sleep_quality != null ? Moon : Zap}
              tone="accent"
            />
            <StatCard
              label="Current Streak"
              value={`${overview.current_streak}d`}
              subtitle={`Longest streak: ${overview.longest_streak} days`}
              icon={Flame}
              tone="amber"
            />
          </div>

          {/* Main Trend Card */}
          <Card className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-wellness-text">Mood & Intensity Trends</h2>
                <p className="text-xs text-wellness-muted mt-0.5">
                  Switch between daily, weekly, and monthly aggregates.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl bg-wellness-bg p-1">
                  {['daily', 'weekly', 'monthly'].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGranularity(g)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-all ${
                        granularity === g
                          ? 'bg-white text-wellness-primaryDark shadow-sm'
                          : 'text-wellness-muted hover:text-wellness-text'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>

                <div className="inline-flex rounded-xl bg-wellness-bg p-1">
                  <button
                    type="button"
                    onClick={() => setMetric('avg_score')}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                      metric === 'avg_score'
                        ? 'bg-white text-wellness-primaryDark shadow-sm'
                        : 'text-wellness-muted hover:text-wellness-text'
                    }`}
                  >
                    Score (1–5)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMetric('avg_intensity')}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                      metric === 'avg_intensity'
                        ? 'bg-white text-wellness-accentDark shadow-sm'
                        : 'text-wellness-muted hover:text-wellness-text'
                    }`}
                  >
                    Intensity (1–10)
                  </button>
                </div>
              </div>
            </div>

            <MoodTrendChart
              data={trendSeries}
              dataKey={metric}
              color={metric === 'avg_score' ? '#8B7CF6' : '#5EC99A'}
              height={290}
            />
          </Card>

          {/* Distribution & Emotion Frequency */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-wellness-text">Mood Distribution</h2>
                <p className="text-xs text-wellness-muted mt-0.5">
                  Frequency of each logged emotional state
                </p>
              </div>
              <MoodDistributionChart data={distribution} height={250} />
            </Card>

            <Card className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-wellness-text">
                  Most Frequent Emotion Tags
                </h2>
                <p className="text-xs text-wellness-muted mt-0.5">
                  Top descriptive tags attached to your mood logs
                </p>
              </div>
              <EmotionFrequencyChart data={trends?.top_emotions || []} height={250} />
            </Card>
          </div>

          {/* Weekday & Intensity */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-wellness-text">
                  Patterns by Day of the Week
                </h2>
                <p className="text-xs text-wellness-muted mt-0.5">
                  Average mood score (1–5) across Monday through Sunday
                </p>
              </div>
              <DayOfWeekChart data={trends?.by_day_of_week || []} height={240} />
            </Card>

            <Card className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-wellness-text">
                  Mood Intensity Analysis
                </h2>
                <p className="text-xs text-wellness-muted mt-0.5">
                  Count of low, moderate, and high-intensity entries
                </p>
              </div>
              <IntensityDistributionChart data={trends?.intensity_buckets || []} height={240} />
            </Card>
          </div>

          {/* Activity Correlations */}
          <Card className="space-y-4">
            <div>
              <h2 className="text-base font-bold text-wellness-text">
                Activity & Mood Correlations
              </h2>
              <p className="text-xs text-wellness-muted mt-0.5">
                Average mood score associated with activities you logged alongside your feelings
              </p>
            </div>
            <ActivityCorrelationChart
              data={trends?.activity_correlations || []}
              sufficient={Boolean(trends?.has_sufficient_activity_data)}
              height={260}
            />
          </Card>
        </div>
      )}
    </div>
  );
}
