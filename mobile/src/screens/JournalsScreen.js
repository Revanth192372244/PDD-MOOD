import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { journalService } from '../api/journalService';
import { moodService } from '../api/moodService';
import { formatDateTime } from '../utils/dateUtils';
import { extractErrorMessage } from '../utils/formatters';
import { getMoodMeta } from '../utils/moodConstants';
import { COLORS, RADIUS } from '../theme/theme';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { JournalFormModal } from '../components/JournalFormModal';
import { EmptyState, LoadingView } from '../components/StatusViews';

export function JournalsScreen() {
  const [entries, setEntries] = useState([]);
  const [moodChoices, setMoodChoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadJournals = useCallback(async ({ pull = false } = {}) => {
    if (pull) setRefreshing(true);
    try {
      const [jRes, mRes] = await Promise.all([
        journalService.listJournals({
          page: 1,
          page_size: 50,
          search: search.trim() || undefined,
        }),
        moodService.listMoods({ page: 1, page_size: 20 }),
      ]);
      setEntries(jRes.items || []);
      setMoodChoices(mRes.items || []);
    } catch (err) {
      Alert.alert('Could not load journals', extractErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search]);

  useFocusEffect(
    useCallback(() => {
      loadJournals();
    }, [loadJournals])
  );

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (editing) {
        await journalService.updateJournal(editing.id, payload);
      } else {
        await journalService.createJournal(payload);
      }
      setModalOpen(false);
      setEditing(null);
      await loadJournals();
    } catch (err) {
      Alert.alert('Save failed', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (item) => {
    Alert.alert(
      'Delete journal entry?',
      'This private reflection will be permanently deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await journalService.deleteJournal(item.id);
              await loadJournals();
            } catch (err) {
              Alert.alert('Delete failed', extractErrorMessage(err));
            }
          },
        },
      ]
    );
  };

  const renderItem = ({ item }) => {
    const linkedMeta = item.linked_mood ? getMoodMeta(item.linked_mood.mood) : null;
    return (
      <Card style={{ gap: 10, marginBottom: 12 }}>
        <View style={styles.topRow}>
          <View style={{ flex: 1, gap: 4 }}>
            <View style={styles.titleRow}>
              <Text style={styles.title} numberOfLines={2}>
                {item.title}
              </Text>
              <Badge label="🔒 Private" tone="neutral" />
            </View>
            <Text style={styles.date}>{formatDateTime(item.created_at)}</Text>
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

        {item.linked_mood && linkedMeta ? (
          <Badge
            label={`Linked: ${linkedMeta.emoji} ${item.linked_mood.mood_label} (${item.linked_mood.intensity}/10)`}
            bgColor={linkedMeta.bg}
            textColor={COLORS.text}
          />
        ) : null}

        <Text style={styles.content}>{item.content}</Text>

        {item.emotion_tags?.length > 0 ? (
          <View style={styles.tagRow}>
            {item.emotion_tags.map((t) => (
              <Badge key={t} label={`#${t}`} tone="secondary" />
            ))}
          </View>
        ) : null}
      </Card>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.pageTitle}>Journal</Text>
          <Text style={styles.pageSub}>Private reflections · Only visible to you</Text>
        </View>
        <Button
          title="New Entry"
          icon="add"
          size="sm"
          onPress={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        />
      </View>

      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={16} color={COLORS.subtle} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search titles, text, or tags…"
            placeholderTextColor={COLORS.subtle}
            returnKeyType="search"
            onSubmitEditing={() => loadJournals()}
            style={styles.searchInput}
          />
          {search ? (
            <Pressable onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={16} color={COLORS.subtle} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {loading ? (
        <LoadingView label="Loading your private journal…" />
      ) : (
        <FlatList
          data={entries}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadJournals({ pull: true })}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="book-outline"
              title="Begin your private journal"
              description="Write reflections, link them to your moods, and keep them strictly private."
              actionTitle="Write First Entry"
              onAction={() => {
                setEditing(null);
                setModalOpen(true);
              }}
            />
          }
        />
      )}

      <JournalFormModal
        visible={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSave}
        initialEntry={editing}
        availableMoods={moodChoices}
        loading={saving}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8,
  },
  pageTitle: { fontSize: 24, fontWeight: '800', color: COLORS.text },
  pageSub: { fontSize: 12, color: COLORS.muted },
  searchWrap: { paddingHorizontal: 16, paddingBottom: 6 },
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
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  titleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  title: { fontSize: 16, fontWeight: '800', color: COLORS.text, flexShrink: 1 },
  date: { fontSize: 11.5, color: COLORS.muted },
  actions: { flexDirection: 'row', gap: 4 },
  iconBtn: { padding: 7, borderRadius: 10, backgroundColor: COLORS.bg },
  content: { fontSize: 13.5, color: COLORS.text, lineHeight: 20 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
