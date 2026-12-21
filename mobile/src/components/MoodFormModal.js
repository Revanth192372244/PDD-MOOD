import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, RADIUS } from '../theme/theme';
import { SUGGESTED_ACTIVITIES, SUGGESTED_EMOTION_TAGS } from '../utils/moodConstants';
import { MoodPicker } from './MoodPicker';
import { Button } from './Button';
import { Input } from './Input';

function ChipGroup({ title, options, selected, onChange, placeholder }) {
  const [custom, setCustom] = useState('');

  const toggle = (item) => {
    const exists = selected.some((v) => v.toLowerCase() === item.toLowerCase());
    if (exists) {
      onChange(selected.filter((v) => v.toLowerCase() !== item.toLowerCase()));
    } else if (selected.length < 12) {
      onChange([...selected, item]);
    }
  };

  const addCustom = () => {
    const t = custom.trim();
    if (!t) return;
    if (!selected.some((v) => v.toLowerCase() === t.toLowerCase()) && selected.length < 12) {
      onChange([...selected, t]);
    }
    setCustom('');
  };

  const allItems = [
    ...options,
    ...selected.filter((v) => !options.some((o) => o.toLowerCase() === v.toLowerCase())),
  ];

  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.sectionLabel}>{title}</Text>
      <View style={styles.chipWrap}>
        {allItems.map((item) => {
          const active = selected.some((v) => v.toLowerCase() === item.toLowerCase());
          return (
            <Pressable
              key={item}
              onPress={() => toggle(item)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{item}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.customRow}>
        <TextInput
          value={custom}
          onChangeText={setCustom}
          placeholder={placeholder}
          placeholderTextColor={COLORS.subtle}
          onSubmitEditing={addCustom}
          style={styles.customInput}
        />
        <Button title="Add" size="sm" variant="secondary" icon="add" onPress={addCustom} />
      </View>
    </View>
  );
}

export function MoodFormModal({ visible, onClose, onSubmit, initialEntry = null, loading = false }) {
  const [mood, setMood] = useState('happy');
  const [intensity, setIntensity] = useState(6);
  const [sleepQuality, setSleepQuality] = useState('');
  const [stressLevel, setStressLevel] = useState('');
  const [emotionTags, setEmotionTags] = useState([]);
  const [activities, setActivities] = useState([]);
  const [notes, setNotes] = useState('');
  const [allowMultiple, setAllowMultiple] = useState(true);

  useEffect(() => {
    if (!visible) return;
    if (initialEntry) {
      setMood(initialEntry.mood);
      setIntensity(initialEntry.intensity);
      setSleepQuality(initialEntry.sleep_quality != null ? String(initialEntry.sleep_quality) : '');
      setStressLevel(initialEntry.stress_level != null ? String(initialEntry.stress_level) : '');
      setEmotionTags(initialEntry.emotion_tags || []);
      setActivities(initialEntry.activities || []);
      setNotes(initialEntry.notes || '');
      setAllowMultiple(true);
    } else {
      setMood('happy');
      setIntensity(6);
      setSleepQuality('');
      setStressLevel('');
      setEmotionTags([]);
      setActivities([]);
      setNotes('');
      setAllowMultiple(true);
    }
  }, [visible, initialEntry]);

  const handleSave = () => {
    const sq = sleepQuality.trim() ? Number(sleepQuality) : null;
    const st = stressLevel.trim() ? Number(stressLevel) : null;
    if (sq !== null && (Number.isNaN(sq) || sq < 1 || sq > 10)) {
      Alert.alert('Invalid Sleep Quality', 'Enter a number between 1 and 10, or leave blank.');
      return;
    }
    if (st !== null && (Number.isNaN(st) || st < 1 || st > 10)) {
      Alert.alert('Invalid Stress Level', 'Enter a number between 1 and 10, or leave blank.');
      return;
    }

    const payload = {
      mood,
      intensity: Math.round(intensity),
      notes: notes.trim() || null,
      emotion_tags: emotionTags,
      activities,
      sleep_quality: sq !== null ? Math.round(sq) : null,
      stress_level: st !== null ? Math.round(st) : null,
    };
    if (!initialEntry) {
      payload.allow_multiple_today = allowMultiple;
    }
    onSubmit(payload);
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>{initialEntry ? 'Edit Mood Entry' : 'Log Mood Check-In'}</Text>
            <Text style={styles.subtitle}>Record your feelings with helpful context</Text>
          </View>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color={COLORS.muted} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <View style={{ gap: 8 }}>
            <Text style={styles.sectionLabel}>How are you feeling?</Text>
            <MoodPicker value={mood} onChange={setMood} />
          </View>

          <View style={styles.sliderCard}>
            <View style={styles.sliderHead}>
              <Text style={styles.sectionLabel}>Mood Intensity</Text>
              <Text style={styles.intensityPill}>{Math.round(intensity)} / 10</Text>
            </View>
            <Slider
              minimumValue={1}
              maximumValue={10}
              step={1}
              value={intensity}
              onValueChange={setIntensity}
              minimumTrackTintColor={COLORS.primary}
              maximumTrackTintColor="#E4E2F3"
              thumbTintColor={COLORS.primary}
            />
            <View style={styles.sliderHints}>
              <Text style={styles.hintText}>Gentle (1)</Text>
              <Text style={styles.hintText}>Moderate (5)</Text>
              <Text style={styles.hintText}>Strong (10)</Text>
            </View>
          </View>

          <View style={styles.row2}>
            <Input
              label="Sleep Quality (1–10)"
              placeholder="Optional"
              keyboardType="number-pad"
              value={sleepQuality}
              onChangeText={setSleepQuality}
              containerStyle={{ flex: 1 }}
            />
            <Input
              label="Stress Level (1–10)"
              placeholder="Optional"
              keyboardType="number-pad"
              value={stressLevel}
              onChangeText={setStressLevel}
              containerStyle={{ flex: 1 }}
            />
          </View>

          <ChipGroup
            title="Emotion Tags"
            options={SUGGESTED_EMOTION_TAGS}
            selected={emotionTags}
            onChange={setEmotionTags}
            placeholder="Custom emotion tag…"
          />

          <ChipGroup
            title="Associated Activities"
            options={SUGGESTED_ACTIVITIES}
            selected={activities}
            onChange={setActivities}
            placeholder="Custom activity…"
          />

          <Input
            label="Notes (optional)"
            placeholder="What influenced your mood today?"
            value={notes}
            onChangeText={setNotes}
            multiline
            maxLength={2000}
          />

          {!initialEntry ? (
            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Allow multiple entries today</Text>
              <Switch
                value={allowMultiple}
                onValueChange={setAllowMultiple}
                trackColor={{ true: COLORS.primary, false: '#D8D8E6' }}
                thumbColor="#FFFFFF"
              />
            </View>
          ) : null}

          <Button
            title={initialEntry ? 'Save Changes' : 'Save Mood Entry'}
            icon="checkmark-circle-outline"
            onPress={handleSave}
            loading={loading}
            style={{ marginTop: 6 }}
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
  body: { padding: 18, gap: 18, paddingBottom: 36 },
  sectionLabel: { fontSize: 13.5, fontWeight: '700', color: COLORS.text },
  sliderCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  sliderHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  intensityPill: {
    backgroundColor: COLORS.primarySoft,
    color: COLORS.primaryDark,
    fontSize: 12,
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  sliderHints: { flexDirection: 'row', justifyContent: 'space-between' },
  hintText: { fontSize: 11, color: COLORS.muted },
  row2: { flexDirection: 'row', gap: 12 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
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
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  switchLabel: { fontSize: 13, fontWeight: '600', color: COLORS.text, flex: 1 },
});
