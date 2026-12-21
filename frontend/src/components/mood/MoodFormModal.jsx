import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { Button, Input, Modal, Textarea } from '../common';
import { MoodPicker } from './MoodPicker';
import { SUGGESTED_ACTIVITIES, SUGGESTED_EMOTION_TAGS } from '../../utils/moodConstants';
import { toDateTimeLocalValue } from '../../utils/dateUtils';

const INITIAL_FORM = {
  mood: 'happy',
  intensity: 6,
  notes: '',
  emotion_tags: [],
  activities: [],
  sleep_quality: '',
  stress_level: '',
  recorded_at: '',
  allow_multiple_today: true,
};

function ChipSelector({ label, suggestions, values, onChange, customPlaceholder }) {
  const [custom, setCustom] = useState('');

  const toggle = (item) => {
    const exists = values.some((v) => v.toLowerCase() === item.toLowerCase());
    if (exists) {
      onChange(values.filter((v) => v.toLowerCase() !== item.toLowerCase()));
    } else if (values.length < 12) {
      onChange([...values, item]);
    }
  };

  const addCustom = () => {
    const trimmed = custom.trim();
    if (!trimmed) return;
    if (!values.some((v) => v.toLowerCase() === trimmed.toLowerCase()) && values.length < 12) {
      onChange([...values, trimmed]);
    }
    setCustom('');
  };

  const allItems = [
    ...suggestions,
    ...values.filter((v) => !suggestions.some((s) => s.toLowerCase() === v.toLowerCase())),
  ];

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-wellness-text">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {allItems.map((item) => {
          const active = values.some((v) => v.toLowerCase() === item.toLowerCase());
          return (
            <button
              key={item}
              type="button"
              onClick={() => toggle(item)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all ${
                active
                  ? 'bg-wellness-primary text-white border-wellness-primary'
                  : 'bg-wellness-bg text-wellness-muted border-wellness-border hover:border-wellness-primary/40 hover:text-wellness-text'
              }`}
            >
              {item}
            </button>
          );
        })}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addCustom();
            }
          }}
          placeholder={customPlaceholder}
          className="flex-1 rounded-xl border border-wellness-border bg-white px-3 py-1.5 text-xs focus:border-wellness-primary focus:outline-none"
        />
        <Button size="sm" variant="secondary" icon={Plus} onClick={addCustom}>
          Add
        </Button>
      </div>
    </div>
  );
}

export function MoodFormModal({ open, onClose, onSubmit, initialEntry = null, loading = false }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!open) return;
    setFormError('');
    if (initialEntry) {
      setForm({
        mood: initialEntry.mood,
        intensity: initialEntry.intensity,
        notes: initialEntry.notes || '',
        emotion_tags: initialEntry.emotion_tags || [],
        activities: initialEntry.activities || [],
        sleep_quality: initialEntry.sleep_quality ?? '',
        stress_level: initialEntry.stress_level ?? '',
        recorded_at: toDateTimeLocalValue(initialEntry.recorded_at),
        allow_multiple_today: true,
      });
    } else {
      setForm({
        ...INITIAL_FORM,
        recorded_at: toDateTimeLocalValue(new Date()),
      });
    }
  }, [open, initialEntry]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.mood) {
      setFormError('Please select a mood.');
      return;
    }

    const payload = {
      mood: form.mood,
      intensity: Number(form.intensity),
      notes: form.notes.trim() || null,
      emotion_tags: form.emotion_tags,
      activities: form.activities,
      sleep_quality: form.sleep_quality === '' ? null : Number(form.sleep_quality),
      stress_level: form.stress_level === '' ? null : Number(form.stress_level),
      recorded_at: form.recorded_at ? new Date(form.recorded_at).toISOString() : undefined,
    };

    if (!initialEntry) {
      payload.allow_multiple_today = form.allow_multiple_today;
    }

    await onSubmit(payload);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialEntry ? 'Edit Mood Check-In' : 'Log a Mood Check-In'}
      subtitle="Capture how you feel right now along with helpful context."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {formError && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-600">
            {formError}
          </div>
        )}

        <div className="space-y-2">
          <p className="text-sm font-medium text-wellness-text">How are you feeling?</p>
          <MoodPicker value={form.mood} onChange={(mood) => setForm((f) => ({ ...f, mood }))} />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="mood-intensity" className="text-sm font-medium text-wellness-text">
              Mood Intensity
            </label>
            <span className="text-sm font-bold text-wellness-primaryDark bg-wellness-primarySoft px-2.5 py-0.5 rounded-full">
              {form.intensity} / 10
            </span>
          </div>
          <input
            id="mood-intensity"
            type="range"
            min="1"
            max="10"
            value={form.intensity}
            onChange={(e) => setForm((f) => ({ ...f, intensity: Number(e.target.value) }))}
            className="w-full wellness-slider"
          />
          <div className="flex justify-between text-[11px] text-wellness-muted">
            <span>Gentle (1)</span>
            <span>Moderate (5)</span>
            <span>Very Strong (10)</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <Input
            label="Date & Time"
            type="datetime-local"
            value={form.recorded_at}
            onChange={(e) => setForm((f) => ({ ...f, recorded_at: e.target.value }))}
          />
          <Input
            label="Sleep Quality (1–10)"
            type="number"
            min="1"
            max="10"
            placeholder="Optional"
            value={form.sleep_quality}
            onChange={(e) => setForm((f) => ({ ...f, sleep_quality: e.target.value }))}
          />
          <Input
            label="Stress Level (1–10)"
            type="number"
            min="1"
            max="10"
            placeholder="Optional"
            value={form.stress_level}
            onChange={(e) => setForm((f) => ({ ...f, stress_level: e.target.value }))}
          />
        </div>

        <ChipSelector
          label="Emotion Tags"
          suggestions={SUGGESTED_EMOTION_TAGS}
          values={form.emotion_tags}
          onChange={(tags) => setForm((f) => ({ ...f, emotion_tags: tags }))}
          customPlaceholder="Add a custom emotion tag…"
        />

        <ChipSelector
          label="Associated Activities"
          suggestions={SUGGESTED_ACTIVITIES}
          values={form.activities}
          onChange={(acts) => setForm((f) => ({ ...f, activities: acts }))}
          customPlaceholder="Add a custom activity…"
        />

        <Textarea
          label="Notes (optional)"
          rows={3}
          placeholder="What contributed to this mood? Any thoughts worth remembering…"
          value={form.notes}
          onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          maxLength={2000}
        />

        {!initialEntry && (
          <label className="flex items-center gap-2.5 text-xs text-wellness-muted cursor-pointer select-none">
            <input
              type="checkbox"
              checked={form.allow_multiple_today}
              onChange={(e) =>
                setForm((f) => ({ ...f, allow_multiple_today: e.target.checked }))
              }
              className="rounded border-wellness-border text-wellness-primary focus:ring-wellness-primary"
            />
            Allow multiple entries on the same day (uncheck to prevent accidental duplicates)
          </label>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-wellness-border/70">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            {initialEntry ? 'Save Changes' : 'Save Mood Entry'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
