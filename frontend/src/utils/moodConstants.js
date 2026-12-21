export const MOOD_OPTIONS = [
  { key: 'very_happy', label: 'Very Happy', emoji: '😄', color: '#5EC99A', bg: '#E9F8F1', score: 5 },
  { key: 'happy', label: 'Happy', emoji: '😊', color: '#8ED6B5', bg: '#EEFAF4', score: 4 },
  { key: 'excited', label: 'Excited', emoji: '🤩', color: '#8B7CF6', bg: '#F2EEFE', score: 5 },
  { key: 'calm', label: 'Calm', emoji: '😌', color: '#83BDF2', bg: '#ECF5FE', score: 4 },
  { key: 'neutral', label: 'Neutral', emoji: '😐', color: '#9DA3C2', bg: '#F1F2F8', score: 3 },
  { key: 'anxious', label: 'Anxious', emoji: '😰', color: '#E8A85B', bg: '#FEF5E9', score: 2 },
  { key: 'stressed', label: 'Stressed', emoji: '😫', color: '#E68A6E', bg: '#FDF1ED', score: 2 },
  { key: 'sad', label: 'Sad', emoji: '😢', color: '#7BA3DA', bg: '#EEF4FC', score: 2 },
  { key: 'very_sad', label: 'Very Sad', emoji: '😭', color: '#6D78B8', bg: '#EEF0F9', score: 1 },
  { key: 'angry', label: 'Angry', emoji: '😠', color: '#DF6E80', bg: '#FDEFF2', score: 1 },
];

export const MOOD_BY_KEY = MOOD_OPTIONS.reduce((acc, item) => {
  acc[item.key] = item;
  return acc;
}, {});

export function getMoodMeta(moodKey) {
  return (
    MOOD_BY_KEY[moodKey] || {
      key: moodKey,
      label: moodKey || 'Unknown',
      emoji: '🙂',
      color: '#8B7CF6',
      bg: '#F2EEFE',
      score: 3,
    }
  );
}

export const SUGGESTED_EMOTION_TAGS = [
  'Grateful',
  'Hopeful',
  'Motivated',
  'Peaceful',
  'Proud',
  'Content',
  'Overwhelmed',
  'Tired',
  'Lonely',
  'Frustrated',
  'Focused',
  'Energized',
  'Restless',
  'Reflective',
];

export const SUGGESTED_ACTIVITIES = [
  'Exercise',
  'Work',
  'Study',
  'Sleep',
  'Socializing',
  'Meditation',
  'Walking',
  'Reading',
  'Music',
  'Cooking',
  'Nature',
  'Family',
  'Gaming',
  'Journaling',
];
