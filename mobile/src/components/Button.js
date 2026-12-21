import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOW } from '../theme/theme';

const VARIANTS = {
  primary: { bg: COLORS.primary, text: COLORS.white, border: COLORS.primary, shadow: SHADOW.soft },
  secondary: { bg: COLORS.white, text: COLORS.text, border: COLORS.border, shadow: {} },
  soft: { bg: COLORS.primarySoft, text: COLORS.primaryDark, border: COLORS.primarySoft, shadow: {} },
  danger: { bg: COLORS.danger, text: COLORS.white, border: COLORS.danger, shadow: {} },
  ghost: { bg: 'transparent', text: COLORS.muted, border: 'transparent', shadow: {} },
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  size = 'md',
  style,
}) {
  const v = VARIANTS[variant] || VARIANTS.primary;
  const padV = size === 'sm' ? 9 : 13;
  const padH = size === 'sm' ? 13 : 18;
  const fontSize = size === 'sm' ? 13 : 15;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: v.bg,
          borderColor: v.border,
          paddingVertical: padV,
          paddingHorizontal: padH,
          opacity: disabled || loading ? 0.6 : pressed ? 0.88 : 1,
        },
        v.shadow,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={v.text} />
      ) : (
        <View style={styles.row}>
          {icon && <Ionicons name={icon} size={size === 'sm' ? 15 : 18} color={v.text} />}
          <Text style={[styles.label, { color: v.text, fontSize }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  label: {
    fontWeight: '700',
  },
});
