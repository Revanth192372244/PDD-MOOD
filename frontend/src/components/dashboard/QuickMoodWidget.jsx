import { useState } from 'react';
import { Check } from 'lucide-react';
import { Button, Card } from '../common';
import { MoodPicker } from '../mood/MoodPicker';

export function QuickMoodWidget({ onQuickLog, loading = false }) {
  const [mood, setMood] = useState('happy');
  const [intensity, setIntensity] = useState(6);
  const [notes, setNotes] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const ok = await onQuickLog({
      mood,
      intensity: Number(intensity),
      notes: notes.trim() || null,
      allow_multiple_today: true,
    });
    if (ok) {
      setNotes('');
    }
  };

  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-wellness-text">Quick Mood Check-In</h2>
          <p className="text-xs text-wellness-muted mt-0.5">
            Takes just 10 seconds to save to your history.
          </p>
        </div>
        <span className="text-xs font-bold text-wellness-primaryDark bg-wellness-primarySoft px-2.5 py-1 rounded-full whitespace-nowrap shrink-0">
          Intensity {intensity}/10
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <MoodPicker value={mood} onChange={setMood} compact />

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-wellness-muted font-medium">
            <span>Gentle (1)</span>
            <span>Intense (10)</span>
          </div>
          <input
            type="range"
            min="1"
            max="10"
            value={intensity}
            onChange={(e) => setIntensity(Number(e.target.value))}
            aria-label="Mood intensity"
            className="w-full wellness-slider"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional short note about how you feel…"
            maxLength={500}
            className="flex-1 rounded-xl border border-wellness-border bg-wellness-bg/60 px-3.5 py-2.5 text-sm text-wellness-text placeholder:text-wellness-muted/70 focus:bg-white focus:border-wellness-primary focus:outline-none"
          />
          <Button type="submit" icon={Check} loading={loading} className="shrink-0">
            Save Mood
          </Button>
        </div>
      </form>
    </Card>
  );
}
