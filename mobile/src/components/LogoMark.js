import React from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { COLORS } from '../theme/theme';

export function LogoMark({ size = 44, showText = true, subtitle }) {
  return (
    <View style={styles.row}>
      <LinearGradient
        colors={['#8B7CF6', '#83BDF2', '#8ED6B5']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.iconBox, { width: size, height: size, borderRadius: Math.round(size * 0.3) }]}
      >
        <Svg viewBox="0 0 32 32" width={size * 0.58} height={size * 0.58} fill="none">
          <Path
            d="M4 17h6l3-8 6 14 3-7h6"
            stroke="#FFFFFF"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </LinearGradient>
      {showText ? (
        <View>
          <Text style={styles.title}>
            Serene<Text style={{ color: COLORS.primary }}>Pulse</Text>
          </Text>
          {subtitle ? <Text style={styles.sub}>{subtitle}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBox: { alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text, letterSpacing: -0.4 },
  sub: { fontSize: 12, color: COLORS.muted, fontWeight: '600', marginTop: 1 },
});
