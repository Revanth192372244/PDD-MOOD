import { Calendar, Clock, Moon, Pencil, Trash2, Zap } from 'lucide-react';
import { Badge, Card } from '../common';
import { getMoodMeta } from '../../utils/moodConstants';
import { formatDate, formatTime } from '../../utils/dateUtils';

export function MoodCard({ entry, onEdit, onDelete }) {
  const meta = getMoodMeta(entry.mood);

  return (
    <Card padding="p-4 sm:p-5" className="hover:border-wellness-primary/40 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3.5 min-w-0">
          <div
            className="h-12 w-12 rounded-2xl flex items-center justify-center text-2xl shrink-0"
            style={{ backgroundColor: meta.bg }}
            aria-hidden="true"
          >
            {meta.emoji}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-wellness-text">{entry.mood_label || meta.label}</h3>
              <Badge
                style={{ backgroundColor: meta.bg, color: '#292A3A' }}
              >
                Intensity {entry.intensity}/10
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-wellness-muted">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                {formatDate(entry.recorded_at)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {formatTime(entry.recorded_at)}
              </span>
              {entry.sleep_quality != null && (
                <span className="inline-flex items-center gap-1">
                  <Moon className="h-3.5 w-3.5 text-wellness-secondary" aria-hidden="true" />
                  Sleep {entry.sleep_quality}/10
                </span>
              )}
              {entry.stress_level != null && (
                <span className="inline-flex items-center gap-1">
                  <Zap className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                  Stress {entry.stress_level}/10
                </span>
              )}
            </div>
          </div>
        </div>

        {(onEdit || onDelete) && (
          <div className="flex items-center gap-1 shrink-0">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(entry)}
                aria-label="Edit mood entry"
                className="p-2 rounded-xl text-wellness-muted hover:text-wellness-primary hover:bg-wellness-primarySoft transition-colors"
              >
                <Pencil className="h-4 w-4" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(entry)}
                aria-label="Delete mood entry"
                className="p-2 rounded-xl text-wellness-muted hover:text-red-600 hover:bg-red-50 transition-colors"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {entry.notes && (
        <p className="mt-3 text-sm text-wellness-text/85 leading-relaxed whitespace-pre-line">
          {entry.notes}
        </p>
      )}

      {(entry.emotion_tags?.length > 0 || entry.activities?.length > 0) && (
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {entry.emotion_tags?.map((tag) => (
            <Badge key={`tag-${tag}`} variant="primary">
              #{tag}
            </Badge>
          ))}
          {entry.activities?.map((act) => (
            <Badge key={`act-${act}`} variant="accent">
              {act}
            </Badge>
          ))}
        </div>
      )}
    </Card>
  );
}
