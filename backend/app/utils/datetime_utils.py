"""UTC datetime utilities and streak calculation."""

from datetime import date, datetime, time, timedelta, timezone


def utc_now() -> datetime:
    """Return current timezone-aware UTC datetime."""
    return datetime.now(timezone.utc)


def ensure_utc(dt: datetime) -> datetime:
    """Ensure a datetime instance is timezone-aware in UTC."""
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def day_bounds_utc(target_date: date) -> tuple[datetime, datetime]:
    """Return inclusive start and exclusive end UTC datetimes for a calendar day."""
    start = datetime.combine(target_date, time.min, tzinfo=timezone.utc)
    end = start + timedelta(days=1)
    return start, end


def parse_date_bounds(
    start_date: date | None,
    end_date: date | None,
) -> tuple[datetime | None, datetime | None]:
    """Convert optional inclusive dates into UTC [start, end_exclusive) bounds."""
    start_dt = datetime.combine(start_date, time.min, tzinfo=timezone.utc) if start_date else None
    end_dt = (
        datetime.combine(end_date + timedelta(days=1), time.min, tzinfo=timezone.utc)
        if end_date
        else None
    )
    return start_dt, end_dt


def calculate_streaks(logged_dates: set[date], today: date | None = None) -> tuple[int, int]:
    """Calculate (current_streak, longest_streak) from a set of logged UTC dates."""
    if not logged_dates:
        return 0, 0

    reference = today or utc_now().date()

    # Current streak stays active if user logged today or yesterday
    current_streak = 0
    cursor = reference if reference in logged_dates else reference - timedelta(days=1)
    while cursor in logged_dates:
        current_streak += 1
        cursor -= timedelta(days=1)

    # Longest streak across entire recorded history
    sorted_dates = sorted(logged_dates)
    longest_streak = 1
    run = 1
    for prev, curr in zip(sorted_dates, sorted_dates[1:]):
        if (curr - prev).days == 1:
            run += 1
            if run > longest_streak:
                longest_streak = run
        else:
            run = 1

    return current_streak, longest_streak
