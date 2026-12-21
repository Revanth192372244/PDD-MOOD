import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { getApiBaseUrl } from '../../api/client';
import { extractErrorMessage } from '../../utils/formatters';
import { COLORS, RADIUS } from '../../theme/theme';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Input } from '../../components/Input';
import { LogoMark } from '../../components/LogoMark';
import { ServerUrlModal } from '../../components/ServerUrlModal';

export function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [serverOpen, setServerOpen] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await login({ email: email.trim(), password });
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to sign in. Check your credentials.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={['#F3F0FF', '#F8F8FC', '#EFF9F4']} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
            <View style={styles.logoWrap}>
              <LogoMark size={48} subtitle="Mood & Wellness" />
            </View>

            <Card style={styles.card}>
              <Text style={styles.heading}>Welcome back</Text>
              <Text style={styles.sub}>
                Sign in to access your moods, journal, and analytics synced with the web app.
              </Text>

              {error ? (
                <View style={styles.errorBox}>
                  <Ionicons name="alert-circle-outline" size={16} color={COLORS.danger} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              <Input
                label="Email address"
                icon="mail-outline"
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={setEmail}
              />

              <Input
                label="Password"
                icon="lock-closed-outline"
                placeholder="Enter your password"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                value={password}
                onChangeText={setPassword}
                rightElement={
                  <Pressable onPress={() => setShowPassword((p) => !p)} style={{ padding: 4 }}>
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={18}
                      color={COLORS.muted}
                    />
                  </Pressable>
                }
              />

              <Pressable
                onPress={() => navigation.navigate('ForgotPassword')}
                style={{ alignSelf: 'flex-end' }}
              >
                <Text style={styles.link}>Forgot password?</Text>
              </Pressable>

              <Button title="Sign in" onPress={handleLogin} loading={loading} />

              <View style={styles.footerRow}>
                <Text style={styles.footerText}>New to SerenePulse? </Text>
                <Pressable onPress={() => navigation.navigate('Register')}>
                  <Text style={styles.link}>Create account</Text>
                </Pressable>
              </View>
            </Card>

            <Pressable onPress={() => setServerOpen(true)} style={styles.serverBtn}>
              <Ionicons name="server-outline" size={14} color={COLORS.muted} />
              <Text style={styles.serverText} numberOfLines={1}>
                Backend: {getApiBaseUrl()}
              </Text>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
      <ServerUrlModal visible={serverOpen} onClose={() => setServerOpen(false)} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: 20, gap: 20 },
  logoWrap: { alignItems: 'center' },
  card: { gap: 14, padding: 22, borderRadius: RADIUS.xl },
  heading: { fontSize: 23, fontWeight: '800', color: COLORS.text, textAlign: 'center' },
  sub: { fontSize: 13, color: COLORS.muted, textAlign: 'center', lineHeight: 19 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerSoft,
    borderRadius: RADIUS.md,
    padding: 11,
  },
  errorText: { flex: 1, fontSize: 12.5, fontWeight: '600', color: COLORS.danger },
  link: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 4 },
  footerText: { fontSize: 13, color: COLORS.muted },
  serverBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.75)',
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  serverText: { fontSize: 11.5, fontWeight: '600', color: COLORS.muted, maxWidth: 270 },
});
