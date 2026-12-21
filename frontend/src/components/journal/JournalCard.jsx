import { Calendar, Link2, Lock, Pencil, Trash2 } from 'lucide-react';
import { Badge, Card } from '../common';
import { formatDateTime } from '../../utils/dateUtils';
import { getMoodMeta } from '../../utils/moodConstants';
import { truncateText } from '../../utils/formatters';

export function JournalCard({ entry, onEdit, onDelete, compact = false }) {
  const linkedMeta = entry.linked_mood ? getMoodMeta(entry.linked_mood.mood) : null;

  return (
    <Card padding="p-4 sm:p-5" className="hover:border-wellness-primary/40 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-wellness-text truncate">{entry.title}</h3>
            <span
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-wellness-muted bg-wellness-bg px-2 py-0.5 rounded-full"
              title="Only visible to you"
            >
              <Lock className="h-3 w-3" aria-hidden="true" />
              Private
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-wellness-muted">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              {formatDateTime(entry.created_at)}
            </span>
            {entry.linked_mood && linkedMeta && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold text-wellness-text"
                style={{ backgroundColor: linkedMeta.bg }}
              >
                <Link2 className="h-3 w-3" aria-hidden="true" />
                {linkedMeta.emoji} {entry.linked_mood.mood_label} ({entry.linked_mood.intensity}/10)
              </span>
            )}
          </div>
        </div>

        {(onEdit || onDelete) && (
          <div className="flex items-center gap-1 shrink-0">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(entry)}
                aria-label="Edit journal entry"
                className="p-2 rounded-xl text-wellness-muted hover:text-wellness-primary hover:bg-wellness-primarySoft transition-colors"
              >
                <Pencil className="h-4 w-4" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(entry)}
                aria-label="Delete journal entry"
                className="p-2 rounded-xl text-wellness-muted hover:text-red-600 hover:bg-red-50 transition-colors"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>

      <p className="mt-3 text-sm text-wellness-text/85 leading-relaxed whitespace-pre-line">
        {compact ? truncateText(entry.content, 160) : entry.content}
      </p>

      {entry.emotion_tags?.length > 0 && (
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {entry.emotion_tags.map((tag) => (
            <Badge key={tag} variant="secondary">
              #{tag}
            </Badge>
          ))}
        </div>
      )}
    </Card>
  );
}
