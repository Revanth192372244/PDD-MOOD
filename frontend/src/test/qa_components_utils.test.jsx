import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  LoadingSpinner,
  Logo,
  Modal,
  Textarea,
} from '../components/common';
import { StatCard } from '../components/dashboard/StatCard';
import { StreakCard } from '../components/dashboard/StreakCard';
import { InsightsPanel } from '../components/dashboard/InsightsPanel';
import { Footer } from '../components/layout/Footer';
import { Navbar } from '../components/layout/Navbar';
import { AuthContext } from '../context/AuthContext';
import { MOOD_OPTIONS, getMoodMeta, SUGGESTED_ACTIVITIES, SUGGESTED_EMOTION_TAGS } from '../utils/moodConstants';
import { daysAgoISO, formatDate, formatDateTime, formatTime, getGreeting, toDateTimeLocalValue, toISODateString } from '../utils/dateUtils';
import { extractErrorMessage, getInitials, truncateText } from '../utils/formatters';

describe('Frontend Unit Utilities', () => {
  it('defines all 10 unique moods with colors and scores', () => {
    expect(MOOD_OPTIONS).toHaveLength(10);
    const keys = new Set(MOOD_OPTIONS.map((m) => m.key));
    expect(keys.size).toBe(10);
  });

  it('returns fallback metadata for unknown mood keys', () => {
    expect(getMoodMeta('mystery').score).toBe(3);
    expect(getMoodMeta('very_happy').label).toBe('Very Happy');
  });

  it('provides suggested emotion tags and activities', () => {
    expect(SUGGESTED_EMOTION_TAGS.length).toBeGreaterThanOrEqual(10);
    expect(SUGGESTED_ACTIVITIES.length).toBeGreaterThanOrEqual(10);
  });

  it('formats valid dates and returns dash for invalid dates', () => {
    expect(formatDate('2026-12-18T10:00:00Z')).not.toBe('—');
    expect(formatDate('bad-date')).toBe('—');
    expect(formatDate('')).toBe('—');
  });

  it('formats date-time and time values cleanly', () => {
    expect(formatDateTime('2026-12-18T10:30:00Z')).not.toBe('—');
    expect(formatTime('2026-12-18T10:30:00Z').length).toBeGreaterThan(2);
    expect(formatTime('invalid')).toBe('');
  });

  it('generates datetime-local and ISO date strings', () => {
    const val = toDateTimeLocalValue('2026-12-18T10:30:00Z');
    expect(val).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(toISODateString(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(daysAgoISO(0)).toBe(toISODateString(new Date()));
  });

  it('builds friendly greetings using first name', () => {
    expect(getGreeting('Maya Rivera')).toMatch(/Maya$/);
    expect(getGreeting('')).toMatch(/Friend$/);
  });

  it('extracts API error messages cleanly for all shapes', () => {
    expect(extractErrorMessage({ response: { data: { error: { message: 'Bad login' } } } })).toBe('Bad login');
    expect(extractErrorMessage({ response: { data: { error: { message: 'Err', details: [{ field: 'email', message: 'invalid' }] } } } })).toBe('email: invalid');
    expect(extractErrorMessage({ message: 'Network Error' })).toMatch(/Unable to reach the server/i);
    expect(extractErrorMessage(null, 'Fallback')).toBe('Fallback');
  });

  it('computes initials accurately', () => {
    expect(getInitials('Maya Rivera')).toBe('MR');
    expect(getInitials('Alex')).toBe('A');
    expect(getInitials('')).toBe('SP');
  });

  it('truncates long text without cutting short strings', () => {
    expect(truncateText('Short', 20)).toBe('Short');
    expect(truncateText('a'.repeat(50), 10).endsWith('…')).toBe(true);
    expect(truncateText('', 10)).toBe('');
  });
});

describe('Frontend Common Components', () => {
  it('renders Logo with tagline', () => {
    render(<MemoryRouter><Logo showTagline /></MemoryRouter>);
    expect(screen.getByText(/Mood & Wellness/i)).toBeInTheDocument();
  });

  it('renders Button loading and disabled states', () => {
    const onClick = vi.fn();
    render(<Button loading onClick={onClick}>Save</Button>);
    const btn = screen.getByRole('button', { name: /Save/i });
    expect(btn).toBeDisabled();
  });

  it('invokes Button onClick handler when enabled', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Click Me</Button>);
    fireEvent.click(screen.getByRole('button', { name: /Click Me/i }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('renders Input with error state and aria-invalid', () => {
    render(<Input label="Email" error="Invalid email" />);
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Invalid email')).toBeInTheDocument();
  });

  it('renders Input hint text when no error', () => {
    render(<Input label="Name" hint="Full legal name" />);
    expect(screen.getByText('Full legal name')).toBeInTheDocument();
  });

  it('renders Textarea with label and error', () => {
    render(<Textarea label="Notes" error="Required" />);
    expect(screen.getByLabelText('Notes')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Required')).toBeInTheDocument();
  });

  it('renders Card and Badge contents', () => {
    render(<Card><Badge variant="accent">Calm</Badge></Card>);
    expect(screen.getByText('Calm')).toBeInTheDocument();
  });

  it('renders EmptyState with action button', () => {
    render(<EmptyState title="No items" description="Add one" action={<button>Add</button>} />);
    expect(screen.getByText('No items')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
  });

  it('renders LoadingSpinner with status role', () => {
    render(<LoadingSpinner label="Syncing…" />);
    expect(screen.getByRole('status')).toHaveTextContent('Syncing…');
  });

  it('portals Modal to document.body and closes on Escape', () => {
    const onClose = vi.fn();
    render(<Modal open title="Test Modal" onClose={onClose}><p>Body</p></Modal>);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('hides Modal when open is false', () => {
    render(<Modal open={false} title="Hidden" onClose={() => {}}><p>Nope</p></Modal>);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders ConfirmDialog and triggers confirm callback', () => {
    const onConfirm = vi.fn();
    render(<ConfirmDialog open title="Delete?" description="Permanent" onConfirm={onConfirm} onClose={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /Confirm/i }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});

describe('Frontend Dashboard & Layout Components', () => {
  it('renders StatCard label, value, and subtitle', () => {
    render(<StatCard label="Total Moods" value={16} subtitle="All recorded" />);
    expect(screen.getByText('Total Moods')).toBeInTheDocument();
    expect(screen.getByText('16')).toBeInTheDocument();
    expect(screen.getByText('All recorded')).toBeInTheDocument();
  });

  it('renders StreakCard logged-today copy', () => {
    render(<StreakCard currentStreak={5} longestStreak={9} loggedToday />);
    expect(screen.getByText(/keep the gentle momentum/i)).toBeInTheDocument();
    expect(screen.getByText('9 days')).toBeInTheDocument();
  });

  it('renders StreakCard nudge copy when not logged today', () => {
    render(<StreakCard currentStreak={0} longestStreak={1} loggedToday={false} />);
    expect(screen.getByText(/Log a quick check-in today/i)).toBeInTheDocument();
    expect(screen.getByText('1 day')).toBeInTheDocument();
  });

  it('renders InsightsPanel entries and count subtitle', () => {
    render(
      <InsightsPanel
        basedOnEntries={4}
        insights={[{ id: '1', title: 'Great sleep link', description: 'Higher scores', tone: 'positive' }]}
      />
    );
    expect(screen.getByText('Great sleep link')).toBeInTheDocument();
    expect(screen.getByText(/4 recorded mood entries/i)).toBeInTheDocument();
  });

  it('renders Footer privacy items and disclaimer', () => {
    render(<MemoryRouter><Footer /></MemoryRouter>);
    expect(screen.getByText(/Argon2id password hashing/i)).toBeInTheDocument();
    expect(screen.getByText(/not a substitute for professional medical advice/i)).toBeInTheDocument();
  });

  it('renders Navbar login/register buttons when signed out', () => {
    render(
      <MemoryRouter>
        <AuthContext.Provider value={{ isAuthenticated: false }}>
          <Navbar />
        </AuthContext.Provider>
      </MemoryRouter>
    );
    expect(screen.getByRole('button', { name: /Log in/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Get Started/i })).toBeInTheDocument();
  });

  it('renders Navbar dashboard button when signed in', () => {
    render(
      <MemoryRouter>
        <AuthContext.Provider value={{ isAuthenticated: true }}>
          <Navbar />
        </AuthContext.Provider>
      </MemoryRouter>
    );
    expect(screen.getByRole('button', { name: /Open Dashboard/i })).toBeInTheDocument();
  });

  it('toggles mobile menu inside Navbar', () => {
    render(
      <MemoryRouter>
        <AuthContext.Provider value={{ isAuthenticated: false }}>
          <Navbar />
        </AuthContext.Provider>
      </MemoryRouter>
    );
    fireEvent.click(screen.getByLabelText(/Toggle navigation menu/i));
    expect(screen.getAllByRole('button', { name: /Get Started/i }).length).toBeGreaterThanOrEqual(2);
  });

  it('renders singular day label when currentStreak is 1', () => {
    render(<StreakCard currentStreak={1} longestStreak={1} loggedToday />);
    expect(screen.getByText('day')).toBeInTheDocument();
  });
});
