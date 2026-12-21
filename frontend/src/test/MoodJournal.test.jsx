import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MoodPicker } from '../components/mood/MoodPicker';
import { QuickMoodWidget } from '../components/dashboard/QuickMoodWidget';
import { MoodCard } from '../components/mood/MoodCard';
import { JournalCard } from '../components/journal/JournalCard';

describe('Mood & Journal Components', () => {
  it('allows selecting among all 10 mood states', async () => {
    const onChange = vi.fn();
    render(<MoodPicker value="neutral" onChange={onChange} />);

    const user = userEvent.setup();
    const calmBtn = screen.getByRole('radio', { name: /Calm/i });
    await user.click(calmBtn);
    expect(onChange).toHaveBeenCalledWith('calm');
    expect(screen.getAllByRole('radio')).toHaveLength(10);
  });

  it('submits a quick mood check-in with note', async () => {
    const onQuickLog = vi.fn().mockResolvedValue(true);
    render(<QuickMoodWidget onQuickLog={onQuickLog} />);

    const user = userEvent.setup();
    await user.click(screen.getByRole('radio', { name: /Very Happy/i }));
    await user.type(screen.getByPlaceholderText(/Optional short note/i), 'Had a great walk');
    await user.click(screen.getByRole('button', { name: /Save Mood/i }));

    await waitFor(() => {
      expect(onQuickLog).toHaveBeenCalledWith({
        mood: 'very_happy',
        intensity: 6,
        notes: 'Had a great walk',
        allow_multiple_today: true,
      });
    });
  });

  it('renders MoodCard and JournalCard metadata cleanly', () => {
    render(
      <>
        <MoodCard
          entry={{
            id: 'm1',
            mood: 'calm',
            mood_label: 'Calm',
            intensity: 7,
            notes: 'Peaceful tea time',
            emotion_tags: ['Peaceful'],
            activities: ['Reading'],
            sleep_quality: 8,
            stress_level: 2,
            recorded_at: '2026-12-18T10:00:00Z',
          }}
        />
        <JournalCard
          entry={{
            id: 'j1',
            title: 'Evening Reflection',
            content: 'Today felt balanced and restorative.',
            emotion_tags: ['Grateful'],
            linked_mood: {
              id: 'm1',
              mood: 'calm',
              mood_label: 'Calm',
              intensity: 7,
              recorded_at: '2026-12-18T10:00:00Z',
            },
            created_at: '2026-12-18T18:00:00Z',
          }}
        />
      </>
    );

    expect(screen.getByText('Peaceful tea time')).toBeInTheDocument();
    expect(screen.getByText('Sleep 8/10')).toBeInTheDocument();
    expect(screen.getByText('Evening Reflection')).toBeInTheDocument();
    expect(screen.getByText(/Private/i)).toBeInTheDocument();
  });
});
