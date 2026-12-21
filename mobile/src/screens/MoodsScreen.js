import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { moodService } from '../api/moodService';
import { formatDateTime } from '../utils/dateUtils';
import { extractErrorMessage } from '../utils/formatters';
import { getMoodMeta, MOOD_OPTIONS } from '../utils/moodConstants';
import { COLORS, RADIUS } from '../theme/theme';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { MoodFormModal } from '../components/MoodFormModal';
import { EmptyState, LoadingView } from '../components/StatusViews';

export function MoodsScreen() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [moodFilter, setMoodFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadMoods = useCallback(async ({ pull = false } = {}) => {
    if (pull) setRefreshing(true);
    try {
      const data = await moodService.getHistory({
        page: 1,
        page_size: 80,
        search: search.trim() || undefined,
        mood: moodFilter || undefined,
      });
      setEntries(data.items || []);
    } catch (err) {
      Alert.alert('Could not load moods', extractErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search, moodFilter]);

  useFocusEffect(
    useCallback(() => {
      loadMoods();
    }, [loadMoods])
  );

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (editing) {
        await moodService.updateMood(editing.id, payload);
      } else {
        const created = await moodService.createMood(payload);
        if (created.warning) {
          Alert.alert('Mood Saved', created.warning);
        }
      }
      setModalOpen(false);
      setEditing(null);
      await loadMoods();
    } catch (err) {
      Alert.alert('Save failed', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (item) => {
    Alert.alert(
      'Delete mood entry?',
      'This entry will be permanently deleted and unlinked from any attached journal.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await moodService.deleteMood(item.id);
              await loadMoods();
            } catch (err) {
              Alert.alert('Delete failed', extractErrorMessage(err));
            }
          },
        },
      ]
    );
  };

  const renderItem = ({ item }) => {
    const meta = getMoodMeta(item.mood);
    return (
      <Card style={{ gap: 10, marginBottom: 12 }}>
        <View style={styles.cardTop}>
          <View style={[styles.emojiBox, { backgroundColor: meta.bg }]}>
            <Text style={{ fontSize: 22 }}>{meta.emoji}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <Text style={styles.moodTitle}>{item.mood_label}</Text>
              <Badge label={`${item.intensity}/10`} bgColor={meta.bg} textColor={COLORS.text} />
            </View>
            <Text style={styles.metaText}>{formatDateTime(item.recorded_at)}</Text>
            {(item.sleep_quality != null || item.stress_level != null) ? (
              <Text style={styles.metaText}>
                {item.sleep_quality != null ? `Sleep ${item.sleep_quality}/10` : ''}
                {item.sleep_quality != null && item.stress_level != null ? '  ·  ' : ''}
                {item.stress_level != null ? `Stress ${item.stress_level}/10` : ''}
              </Text>
            ) : null}
          </View>
          <View style={styles.actions}>
            <Pressable
              onPress={() => {
                setEditing(item);
                setModalOpen(true);
              }}
              style={styles.iconBtn}
            >
              <Ionicons name="pencil-outline" size={18} color={COLORS.primary} />
            </Pressable>
            <Pressable onPress={() => confirmDelete(item)} style={styles.iconBtn}>
              <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
            </Pressable>
          </View>
        </View>

        {item.notes ? <Text style={styles.notes}>{item.notes}</Text> : null}

        {(item.emotion_tags?.length > 0 || item.activities?.length > 0) ? (
          <View style={styles.chipRow}>
            {item.emotion_tags?.map((t) => (
              <Badge key={`t-${t}`} label={`#${t}`} tone="primary" />
            ))}
            {item.activities?.map((a) => (
              <Badge key={`a-${a}`} label={a} tone="accent" />
            ))}
          </View>
        ) : null}
      </Card>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.pageTitle}>Mood Log</Text>
          <Text style={styles.pageSub}>{entries.length} entries shown</Text>
        </View>
        <Button
          title="Log Mood"
          icon="add"
          size="sm"
          onPress={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        />
      </View>

      <View style={styles.filterWrap}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={16} color={COLORS.subtle} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search notes, tags, activities…"
            placeholderTextColor={COLORS.subtle}
            returnKeyType="search"
            onSubmitEditing={() => loadMoods()}
            style={styles.searchInput}
          />
          {search ? (
            <Pressable onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={16} color={COLORS.subtle} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
          <Pressable
            onPress={() => setMoodFilter('')}
            style={[styles.filterPill, !moodFilter && styles.filterPillActive]}
          >
            <Text style={[styles.filterText, !moodFilter && styles.filterTextActive]}>All</Text>
          </Pressable>
          {MOOD_OPTIONS.map((opt) => {
            const active = moodFilter === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => setMoodFilter(active ? '' : opt.key)}
                style={[styles.filterPill, active && styles.filterPillActive]}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {opt.emoji} {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <LoadingView label="Loading mood history…" />
      ) : (
        <FlatList
          data={entries}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadMoods({ pull: true })}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="happy-outline"
              title="No matching moods"
              description="Try clearing your filter or record your first daily check-in."
              actionTitle="Log First Mood"
              onAction={() => {
                setEditing(null);
                setModalOpen(true);
              }}
            />
          }
        />
      )}

      <MoodFormModal
        visible={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSave}
        initialEntry={editing}
        loading={saving}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8,
  },
  pageTitle: { fontSize: 24, fontWeight: '800', color: COLORS.text },
  pageSub: { fontSize: 12, color: COLORS.muted },
  filterWrap: { paddingHorizontal: 16, gap: 10, paddingBottom: 6 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    height: 42,
  },
  searchInput: { flex: 1, fontSize: 13.5, color: COLORS.text },
  filterPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterPillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterText: { fontSize: 12, fontWeight: '600', color: COLORS.muted },
  filterTextActive: { color: COLORS.white },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 11 },
  emojiBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodTitle: { fontSize: 15.5, fontWeight: '800', color: COLORS.text },
  metaText: { fontSize: 11.5, color: COLORS.muted, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 4 },
  iconBtn: { padding: 7, borderRadius: 10, backgroundColor: COLORS.bg },
  notes: { fontSize: 13.5, color: COLORS.text, lineHeight: 19 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
