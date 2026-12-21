import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MOOD_OPTIONS } from '../utils/moodConstants';
import { COLORS, RADIUS } from '../theme/theme';

export function MoodPicker({ value, onChange }) {
  return (
    <View style={styles.grid}>
      {MOOD_OPTIONS.map((opt) => {
        const selected = value === opt.key;
        return (
          <Pressable
            key={opt.key}
            onPress={() => onChange(opt.key)}
            style={[
              styles.tile,
              selected && {
                backgroundColor: opt.bg,
                borderColor: opt.color,
              },
            ]}
          >
            <Text style={styles.emoji}>{opt.emoji}</Text>
            <Text style={styles.label} numberOfLines={1}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
  },
  tile: {
    width: '18.2%',
    minWidth: 58,
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 3,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  emoji: { fontSize: 22 },
  label: {
    marginTop: 4,
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
  },
});
