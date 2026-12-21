import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS } from '../theme/theme';

const TONES = {
  primary: { bg: COLORS.primarySoft, text: COLORS.primaryDark },
  secondary: { bg: COLORS.secondarySoft, text: COLORS.secondaryDark },
  accent: { bg: COLORS.accentSoft, text: COLORS.accentDark },
  neutral: { bg: '#F0F1F7', text: COLORS.muted },
  amber: { bg: COLORS.amberSoft, text: '#A96D24' },
};

export function Badge({ label, tone = 'primary', bgColor, textColor, style }) {
  const t = TONES[tone] || TONES.primary;
  return (
    <View style={[styles.badge, { backgroundColor: bgColor || t.bg }, style]}>
      <Text style={[styles.text, { color: textColor || t.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: RADIUS.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
  },
});
