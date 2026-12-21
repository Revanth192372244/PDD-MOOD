import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { Button, Input, Modal, Textarea } from '../common';
import { SUGGESTED_EMOTION_TAGS, getMoodMeta } from '../../utils/moodConstants';
import { formatDateTime } from '../../utils/dateUtils';

export function JournalFormModal({
  open,
  onClose,
  onSubmit,
  initialEntry = null,
  availableMoods = [],
  loading = false,
}) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [emotionTags, setEmotionTags] = useState([]);
  const [moodId, setMoodId] = useState('');
  const [customTag, setCustomTag] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setCustomTag('');
    if (initialEntry) {
      setTitle(initialEntry.title || '');
      setContent(initialEntry.content || '');
      setEmotionTags(initialEntry.emotion_tags || []);
      setMoodId(initialEntry.mood_id || '');
    } else {
      setTitle('');
      setContent('');
      setEmotionTags([]);
      setMoodId('');
    }
  }, [open, initialEntry]);

  const toggleTag = (tag) => {
    const exists = emotionTags.some((t) => t.toLowerCase() === tag.toLowerCase());
    if (exists) {
      setEmotionTags(emotionTags.filter((t) => t.toLowerCase() !== tag.toLowerCase()));
    } else if (emotionTags.length < 12) {
      setEmotionTags([...emotionTags, tag]);
    }
  };

  const addCustomTag = () => {
    const trimmed = customTag.trim();
    if (!trimmed) return;
    if (!emotionTags.some((t) => t.toLowerCase() === trimmed.toLowerCase()) && emotionTags.length < 12) {
      setEmotionTags([...emotionTags, trimmed]);
    }
    setCustomTag('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a title for your journal entry.');
      return;
    }
    if (!content.trim()) {
      setError('Please write your reflection before saving.');
      return;
    }
    setError('');
    await onSubmit({
      title: title.trim(),
      content: content.trim(),
      emotion_tags: emotionTags,
      mood_id: moodId || null,
    });
  };

  const tagOptions = [
    ...SUGGESTED_EMOTION_TAGS,
    ...emotionTags.filter((t) => !SUGGESTED_EMOTION_TAGS.some((s) => s.toLowerCase() === t.toLowerCase())),
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialEntry ? 'Edit Journal Entry' : 'New Private Journal Entry'}
      subtitle="Your reflections remain strictly private to your account."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-600">
            {error}
          </div>
        )}

        <Input
          label="Title"
          placeholder="Give this reflection a meaningful title…"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={160}
          required
        />

        <Textarea
          label="Reflection"
          rows={7}
          placeholder="Write freely about your day, thoughts, wins, or challenges…"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={15000}
          required
        />

        <div className="space-y-1.5">
          <label htmlFor="linked-mood-select" className="block text-sm font-medium text-wellness-text">
            Link to a Mood Entry (optional)
          </label>
          <select
            id="linked-mood-select"
            value={moodId}
            onChange={(e) => setMoodId(e.target.value)}
            className="w-full rounded-xl border border-wellness-border bg-white px-3.5 py-2.5 text-sm text-wellness-text focus:border-wellness-primary focus:outline-none focus:ring-2 focus:ring-wellness-primary/15"
          >
            <option value="">No linked mood entry</option>
            {availableMoods.map((m) => {
              const meta = getMoodMeta(m.mood);
              return (
                <option key={m.id} value={m.id}>
                  {meta.emoji} {m.mood_label} ({m.intensity}/10) — {formatDateTime(m.recorded_at)}
                </option>
              );
            })}
          </select>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium text-wellness-text">Emotion Tags</p>
          <div className="flex flex-wrap gap-1.5">
            {tagOptions.map((tag) => {
              const active = emotionTags.some((t) => t.toLowerCase() === tag.toLowerCase());
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all ${
                    active
                      ? 'bg-wellness-secondary text-white border-wellness-secondary'
                      : 'bg-wellness-bg text-wellness-muted border-wellness-border hover:border-wellness-secondary/50'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={customTag}
              onChange={(e) => setCustomTag(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCustomTag();
                }
              }}
              placeholder="Add custom tag…"
              className="flex-1 rounded-xl border border-wellness-border bg-white px-3 py-1.5 text-xs focus:border-wellness-primary focus:outline-none"
            />
            <Button size="sm" variant="secondary" icon={Plus} onClick={addCustomTag}>
              Add
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-wellness-border/70">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            {initialEntry ? 'Update Entry' : 'Save Reflection'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
