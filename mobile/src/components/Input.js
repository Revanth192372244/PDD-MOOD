import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS } from '../theme/theme';

export function Input({
  label,
  error,
  hint,
  icon,
  rightElement,
  multiline = false,
  containerStyle,
  inputStyle,
  ...props
}) {
  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View
        style={[
          styles.field,
          multiline && styles.fieldMultiline,
          error && styles.fieldError,
        ]}
      >
        {icon ? (
          <Ionicons
            name={icon}
            size={18}
            color={COLORS.subtle}
            style={[styles.leftIcon, multiline && { marginTop: 2 }]}
          />
        ) : null}
        <TextInput
          placeholderTextColor={COLORS.subtle}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          style={[styles.input, multiline && styles.inputMultiline, inputStyle]}
          {...props}
        />
        {rightElement || null}
      </View>
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 13,
    minHeight: 46,
  },
  fieldMultiline: {
    alignItems: 'flex-start',
    paddingVertical: 10,
    minHeight: 110,
  },
  fieldError: { borderColor: COLORS.danger },
  leftIcon: { marginRight: 9 },
  input: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
    paddingVertical: 8,
  },
  inputMultiline: {
    minHeight: 92,
  },
  error: { fontSize: 12, fontWeight: '600', color: COLORS.danger },
  hint: { fontSize: 12, color: COLORS.muted },
});
