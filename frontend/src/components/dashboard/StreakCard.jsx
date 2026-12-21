import { Flame, Trophy } from 'lucide-react';
import { Card } from '../common';

export function StreakCard({ currentStreak = 0, longestStreak = 0, loggedToday = false }) {
  return (
    <Card className="bg-wellness-soft border-wellness-primary/20">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-wellness-primaryDark">
            Tracking Streak
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-wellness-text">{currentStreak}</span>
            <span className="text-sm font-semibold text-wellness-muted">
              {currentStreak === 1 ? 'day' : 'days'}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-wellness-muted">
            {loggedToday
              ? "Checked in today — keep the gentle momentum going!"
              : "Log a quick check-in today to keep your streak alive."}
          </p>
        </div>
        <div className="h-14 w-14 rounded-2xl bg-wellness-gradient text-white flex items-center justify-center shadow-soft shrink-0">
          <Flame className="h-7 w-7" aria-hidden="true" />
        </div>
      </div>

      <div className="mt-4 pt-3.5 border-t border-wellness-primary/15 flex items-center justify-between text-xs">
        <span className="inline-flex items-center gap-1.5 text-wellness-muted font-medium">
          <Trophy className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
          Longest streak
        </span>
        <span className="font-bold text-wellness-text">
          {longestStreak} {longestStreak === 1 ? 'day' : 'days'}
        </span>
      </div>
    </Card>
  );
}
