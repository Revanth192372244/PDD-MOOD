import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Lock,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  LoadingSpinner,
} from '../../components/common';
import { JournalCard } from '../../components/journal/JournalCard';
import { JournalFormModal } from '../../components/journal/JournalFormModal';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../hooks/useToast';
import { journalService } from '../../services/journalService';
import { moodService } from '../../services/moodService';
import { extractErrorMessage } from '../../utils/formatters';

export function JournalsPage() {
  const toast = useToast();

  const [entries, setEntries] = useState([]);
  const [recentMoods, setRecentMoods] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadJournals = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await journalService.listJournals({
        page,
        page_size: 10,
        search: debouncedSearch,
        start_date: startDate,
        end_date: endDate,
      });
      setEntries(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load journal entries.'));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, startDate, endDate]);

  const loadMoodChoices = useCallback(async () => {
    try {
      const res = await moodService.listMoods({ page: 1, page_size: 30 });
      setRecentMoods(res.items || []);
    } catch {
      setRecentMoods([]);
    }
  }, []);

  useEffect(() => {
    loadJournals();
  }, [loadJournals]);

  useEffect(() => {
    loadMoodChoices();
  }, [loadMoodChoices]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, startDate, endDate]);

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (editingEntry) {
        await journalService.updateJournal(editingEntry.id, payload);
        toast.success('Journal reflection updated.', 'Saved');
      } else {
        await journalService.createJournal(payload);
        toast.success('Private journal entry saved.', 'Entry created');
      }
      setFormOpen(false);
      setEditingEntry(null);
      await loadJournals();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Unable to save journal entry.'));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await journalService.deleteJournal(deleteTarget.id);
      toast.success('Journal entry deleted.');
      setDeleteTarget(null);
      await loadJournals();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Unable to delete journal entry.'));
    } finally {
      setDeleting(false);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const hasFilters = Boolean(search || startDate || endDate);

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-wellness-text tracking-tight">
            Personal Journal
          </h1>
          <p className="text-sm text-wellness-muted mt-1 inline-flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-wellness-accentDark" aria-hidden="true" />
            Private reflections visible only to your account.
          </p>
        </div>
        <Button
          icon={Plus}
          onClick={() => {
            setEditingEntry(null);
            loadMoodChoices();
            setFormOpen(true);
          }}
        >
          New Entry
        </Button>
      </div>

      {/* Filters */}
      <Card padding="p-4 sm:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-wellness-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search titles, text, or tags…"
              aria-label="Search journal entries"
              className="w-full rounded-xl border border-wellness-border bg-white pl-10 pr-3.5 py-2.5 text-sm focus:border-wellness-primary focus:outline-none"
            />
          </div>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Filter from date"
            className="w-full rounded-xl border border-wellness-border bg-white px-3.5 py-2.5 text-sm focus:border-wellness-primary focus:outline-none"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="Filter to date"
            className="w-full rounded-xl border border-wellness-border bg-white px-3.5 py-2.5 text-sm focus:border-wellness-primary focus:outline-none"
          />
        </div>
        <div className="mt-3 flex items-center justify-between text-xs text-wellness-muted">
          <span>
            {total} {total === 1 ? 'reflection' : 'reflections'}
          </span>
          {hasFilters && (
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

      {/* Content */}
      {loading ? (
        <LoadingSpinner label="Loading your journal…" />
      ) : error ? (
        <Card className="text-center py-10 space-y-3">
          <p className="text-sm font-semibold text-red-600">{error}</p>
          <Button variant="secondary" onClick={loadJournals}>
            Try again
          </Button>
        </Card>
      ) : entries.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={hasFilters ? 'No journal entries match your filter' : 'Begin your private journal'}
          description={
            hasFilters
              ? 'Adjust your search query or date filters to view older reflections.'
              : 'Write freely about your day, link a mood record, and track your emotional reflections privately.'
          }
          action={
            hasFilters ? (
              <Button variant="secondary" onClick={resetFilters}>
                Clear Filters
              </Button>
            ) : (
              <Button
                icon={Plus}
                onClick={() => {
                  setEditingEntry(null);
                  setFormOpen(true);
                }}
              >
                Write First Entry
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {entries.map((entry) => (
            <JournalCard
              key={entry.id}
              entry={entry}
              onEdit={(item) => {
                setEditingEntry(item);
                loadMoodChoices();
                setFormOpen(true);
              }}
              onDelete={setDeleteTarget}
            />
          ))}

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

      <JournalFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingEntry(null);
        }}
        onSubmit={handleSave}
        initialEntry={editingEntry}
        availableMoods={recentMoods}
        loading={saving}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete journal entry?"
        description="This private reflection will be permanently deleted and cannot be recovered."
        confirmLabel="Delete reflection"
        loading={deleting}
      />
    </div>
  );
}
