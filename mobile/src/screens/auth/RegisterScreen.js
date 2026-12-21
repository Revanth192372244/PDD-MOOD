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
import { extractErrorMessage } from '../../utils/formatters';
import { COLORS, RADIUS } from '../../theme/theme';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Input } from '../../components/Input';
import { LogoMark } from '../../components/LogoMark';

export function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async () => {
    setError('');
    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters long.');
      return;
    }
    if (!email.trim()) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
      setError('Password must be 8+ characters and include a letter and a number.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password });
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to create your account right now.'));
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
            <View style={{ alignItems: 'center' }}>
              <LogoMark size={46} subtitle="Mood & Wellness" />
            </View>

            <Card style={styles.card}>
              <Text style={styles.heading}>Create your account</Text>
              <Text style={styles.sub}>
                Your account syncs seamlessly between mobile and the SerenePulse web app.
              </Text>

              {error ? (
                <View style={styles.errorBox}>
                  <Ionicons name="alert-circle-outline" size={16} color={COLORS.danger} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              <Input
                label="Full name"
                icon="person-outline"
                placeholder="Alex Rivera"
                value={name}
                onChangeText={setName}
              />
              <Input
                label="Email address"
                icon="mail-outline"
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
              <Input
                label="Password"
                icon="lock-closed-outline"
                placeholder="8+ characters with a number"
                secureTextEntry
                autoCapitalize="none"
                value={password}
                onChangeText={setPassword}
                hint="Minimum 8 characters including at least one letter and one number."
              />
              <Input
                label="Confirm password"
                icon="lock-closed-outline"
                placeholder="Re-enter your password"
                secureTextEntry
                autoCapitalize="none"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
              />

              <Button title="Create Account" onPress={handleRegister} loading={loading} />

              <View style={styles.footerRow}>
                <Text style={styles.footerText}>Already have an account? </Text>
                <Pressable onPress={() => navigation.navigate('Login')}>
                  <Text style={styles.link}>Sign in</Text>
                </Pressable>
              </View>
            </Card>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: 20, gap: 18 },
  card: { gap: 13, padding: 22, borderRadius: RADIUS.xl },
  heading: { fontSize: 22, fontWeight: '800', color: COLORS.text, textAlign: 'center' },
  sub: { fontSize: 13, color: COLORS.muted, textAlign: 'center', lineHeight: 18 },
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
});
