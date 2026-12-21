import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, RotateCcw, Search, SmilePlus } from 'lucide-react';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  LoadingSpinner,
} from '../../components/common';
import { MoodCard } from '../../components/mood/MoodCard';
import { MoodFormModal } from '../../components/mood/MoodFormModal';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../hooks/useToast';
import { moodService } from '../../services/moodService';
import { MOOD_OPTIONS } from '../../utils/moodConstants';
import { extractErrorMessage } from '../../utils/formatters';

export function MoodsPage() {
  const toast = useToast();

  const [entries, setEntries] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [moodFilter, setMoodFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadMoods = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await moodService.getHistory({
        page,
        page_size: 12,
        search: debouncedSearch,
        mood: moodFilter,
        start_date: startDate,
        end_date: endDate,
      });
      setEntries(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load mood history.'));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, moodFilter, startDate, endDate]);

  useEffect(() => {
    loadMoods();
  }, [loadMoods]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, moodFilter, startDate, endDate]);

  const handleOpenCreate = () => {
    setEditingEntry(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (entry) => {
    setEditingEntry(entry);
    setFormOpen(true);
  };

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (editingEntry) {
        await moodService.updateMood(editingEntry.id, payload);
        toast.success('Mood entry updated.', 'Saved');
      } else {
        const created = await moodService.createMood(payload);
        toast.success(`Logged "${created.mood_label}" check-in.`, 'Mood recorded');
        if (created.warning) toast.info(created.warning);
      }
      setFormOpen(false);
      setEditingEntry(null);
      await loadMoods();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Unable to save mood entry.'));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await moodService.deleteMood(deleteTarget.id);
      toast.success('Mood entry deleted.');
      setDeleteTarget(null);
      await loadMoods();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not delete mood entry.'));
    } finally {
      setDeleting(false);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setMoodFilter('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const hasActiveFilters = Boolean(search || moodFilter || startDate || endDate);

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-wellness-text tracking-tight">
            Mood Log & History
          </h1>
          <p className="text-sm text-wellness-muted mt-1">
            Record how you feel, track sleep and stress context, and search past entries.
          </p>
        </div>
        <Button icon={Plus} onClick={handleOpenCreate}>
          Log Mood
        </Button>
      </div>

      {/* Filters */}
      <Card padding="p-4 sm:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-wellness-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes, tags, activities…"
              aria-label="Search mood history"
              className="w-full rounded-xl border border-wellness-border bg-white pl-10 pr-3.5 py-2.5 text-sm focus:border-wellness-primary focus:outline-none"
            />
          </div>

          <select
            value={moodFilter}
            onChange={(e) => setMoodFilter(e.target.value)}
            aria-label="Filter by mood"
            className="w-full rounded-xl border border-wellness-border bg-white px-3.5 py-2.5 text-sm text-wellness-text focus:border-wellness-primary focus:outline-none"
          >
            <option value="">All moods</option>
            {MOOD_OPTIONS.map((m) => (
              <option key={m.key} value={m.key}>
                {m.emoji} {m.label}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Start date"
            className="w-full rounded-xl border border-wellness-border bg-white px-3.5 py-2.5 text-sm text-wellness-text focus:border-wellness-primary focus:outline-none"
          />

          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="End date"
            className="w-full rounded-xl border border-wellness-border bg-white px-3.5 py-2.5 text-sm text-wellness-text focus:border-wellness-primary focus:outline-none"
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-wellness-muted">
          <span>
            {total} {total === 1 ? 'entry' : 'entries'} found
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-semibold text-wellness-primary hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset filters
            </button>
          )}
        </div>
      </Card>

      {/* Results */}
      {loading ? (
        <LoadingSpinner label="Loading mood entries…" />
      ) : error ? (
        <Card className="text-center py-10 space-y-3">
          <p className="text-sm font-semibold text-red-600">{error}</p>
          <Button variant="secondary" onClick={loadMoods}>
            Try again
          </Button>
        </Card>
      ) : entries.length === 0 ? (
        <EmptyState
          icon={SmilePlus}
          title={hasActiveFilters ? 'No matching mood entries' : 'No mood check-ins yet'}
          description={
            hasActiveFilters
              ? 'Try clearing your search or widening the selected date range.'
              : 'Start building emotional awareness by recording your first daily check-in.'
          }
          action={
            hasActiveFilters ? (
              <Button variant="secondary" onClick={resetFilters}>
                Clear Filters
              </Button>
            ) : (
              <Button icon={Plus} onClick={handleOpenCreate}>
                Log First Mood
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3.5">
            {entries.map((entry) => (
              <MoodCard
                key={entry.id}
                entry={entry}
                onEdit={handleOpenEdit}
                onDelete={setDeleteTarget}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button
                variant="secondary"
                size="sm"
                icon={ChevronLeft}
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <span className="text-xs font-semibold text-wellness-muted">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          )}
        </div>
      )}

      <MoodFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingEntry(null);
        }}
        onSubmit={handleSave}
        initialEntry={editingEntry}
        loading={saving}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete mood entry?"
        description="This mood record will be permanently removed and unlinked from any attached journal entry."
        confirmLabel="Delete entry"
        loading={deleting}
      />
    </div>
  );
}
