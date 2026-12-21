import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, RADIUS } from '../theme/theme';
import { getMoodMeta, SUGGESTED_EMOTION_TAGS } from '../utils/moodConstants';
import { formatDateTime } from '../utils/dateUtils';
import { Button } from './Button';
import { Input } from './Input';

export function JournalFormModal({
  visible,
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

  useEffect(() => {
    if (!visible) return;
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
  }, [visible, initialEntry]);

  const toggleTag = (tag) => {
    const exists = emotionTags.some((t) => t.toLowerCase() === tag.toLowerCase());
    if (exists) {
      setEmotionTags(emotionTags.filter((t) => t.toLowerCase() !== tag.toLowerCase()));
    } else if (emotionTags.length < 12) {
      setEmotionTags([...emotionTags, tag]);
    }
  };

  const addCustomTag = () => {
    const t = customTag.trim();
    if (!t) return;
    if (!emotionTags.some((x) => x.toLowerCase() === t.toLowerCase()) && emotionTags.length < 12) {
      setEmotionTags([...emotionTags, t]);
    }
    setCustomTag('');
  };

  const handleSave = () => {
    if (!title.trim()) {
      Alert.alert('Title required', 'Please enter a title for this journal entry.');
      return;
    }
    if (!content.trim()) {
      Alert.alert('Reflection required', 'Please write your reflection before saving.');
      return;
    }
    onSubmit({
      title: title.trim(),
      content: content.trim(),
      emotion_tags: emotionTags,
      mood_id: moodId || null,
    });
  };

  const allTags = [
    ...SUGGESTED_EMOTION_TAGS,
    ...emotionTags.filter((t) => !SUGGESTED_EMOTION_TAGS.some((s) => s.toLowerCase() === t.toLowerCase())),
  ];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>{initialEntry ? 'Edit Journal Entry' : 'New Private Journal'}</Text>
            <Text style={styles.subtitle}>Strictly private to your account</Text>
          </View>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color={COLORS.muted} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Input
            label="Title"
            placeholder="Give this reflection a meaningful title…"
            value={title}
            onChangeText={setTitle}
            maxLength={160}
          />

          <Input
            label="Reflection"
            placeholder="Write freely about your day, thoughts, wins, or challenges…"
            value={content}
            onChangeText={setContent}
            multiline
            inputStyle={{ minHeight: 150 }}
            maxLength={15000}
          />

          <View style={{ gap: 8 }}>
            <Text style={styles.sectionLabel}>Link to a Mood Entry (optional)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              <Pressable
                onPress={() => setMoodId('')}
                style={[styles.moodChip, !moodId && styles.moodChipActive]}
              >
                <Text style={[styles.moodChipText, !moodId && styles.moodChipTextActive]}>None</Text>
              </Pressable>
              {availableMoods.slice(0, 12).map((m) => {
                const meta = getMoodMeta(m.mood);
                const active = moodId === m.id;
                return (
                  <Pressable
                    key={m.id}
                    onPress={() => setMoodId(m.id)}
                    style={[styles.moodChip, active && styles.moodChipActive]}
                  >
                    <Text style={[styles.moodChipText, active && styles.moodChipTextActive]}>
                      {meta.emoji} {m.mood_label} · {formatDateTime(m.recorded_at)}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={styles.sectionLabel}>Emotion Tags</Text>
            <View style={styles.chipWrap}>
              {allTags.map((tag) => {
                const active = emotionTags.some((t) => t.toLowerCase() === tag.toLowerCase());
                return (
                  <Pressable
                    key={tag}
                    onPress={() => toggleTag(tag)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{tag}</Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.customRow}>
              <TextInput
                value={customTag}
                onChangeText={setCustomTag}
                placeholder="Custom emotion tag…"
                placeholderTextColor={COLORS.subtle}
                onSubmitEditing={addCustomTag}
                style={styles.customInput}
              />
              <Button title="Add" size="sm" variant="secondary" icon="add" onPress={addCustomTag} />
            </View>
          </View>

          <Button
            title={initialEntry ? 'Update Reflection' : 'Save Private Entry'}
            icon="lock-closed-outline"
            onPress={handleSave}
            loading={loading}
          />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  closeBtn: { padding: 6, borderRadius: 12, backgroundColor: COLORS.bg },
  body: { padding: 18, gap: 16, paddingBottom: 36 },
  sectionLabel: { fontSize: 13.5, fontWeight: '700', color: COLORS.text },
  moodChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  moodChipActive: { backgroundColor: COLORS.primarySoft, borderColor: COLORS.primary },
  moodChipText: { fontSize: 12, fontWeight: '600', color: COLORS.muted },
  moodChipTextActive: { color: COLORS.primaryDark },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.secondary, borderColor: COLORS.secondary },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.muted },
  chipTextActive: { color: COLORS.white },
  customRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  customInput: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: COLORS.text,
  },
});
