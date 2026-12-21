import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authService } from '../../api/authService';
import { extractErrorMessage } from '../../utils/formatters';
import { COLORS, RADIUS } from '../../theme/theme';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Input } from '../../components/Input';
import { LogoMark } from '../../components/LogoMark';

export function ForgotPasswordScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleSubmit = async () => {
    if (!email.trim()) {
      setError('Enter your registered email address.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const data = await authService.forgotPassword(email.trim());
      setResult(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={['#F3F0FF', '#F8F8FC', '#EFF9F4']} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: 'center' }}>
            <LogoMark size={44} subtitle="Password Recovery" />
          </View>
          <Card style={styles.card}>
            <Text style={styles.heading}>Forgot password?</Text>
            <Text style={styles.sub}>Request a single-use reset token for your account.</Text>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            {result ? (
              <View style={{ gap: 12 }}>
                <View style={styles.successBox}>
                  <Text style={styles.successText}>{result.message}</Text>
                </View>
                {result.reset_token_preview ? (
                  <View style={styles.previewBox}>
                    <Text style={styles.previewTitle}>Development Reset Token</Text>
                    <Text style={styles.token} selectable>{result.reset_token_preview}</Text>
                    <Button
                      title="Continue to Reset Password"
                      size="sm"
                      onPress={() =>
                        navigation.navigate('ResetPassword', { token: result.reset_token_preview })
                      }
                    />
                  </View>
                ) : (
                  <Button
                    title="Enter Reset Token"
                    variant="secondary"
                    onPress={() => navigation.navigate('ResetPassword')}
                  />
                )}
              </View>
            ) : (
              <>
                <Input
                  label="Email address"
                  icon="mail-outline"
                  placeholder="you@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                />
                <Button title="Request Reset Token" onPress={handleSubmit} loading={loading} />
              </>
            )}

            <Pressable onPress={() => navigation.navigate('Login')} style={{ alignSelf: 'center', marginTop: 4 }}>
              <Text style={styles.link}>← Back to Sign in</Text>
            </Pressable>
          </Card>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: 20, gap: 18 },
  card: { gap: 14, padding: 22, borderRadius: RADIUS.xl },
  heading: { fontSize: 22, fontWeight: '800', color: COLORS.text, textAlign: 'center' },
  sub: { fontSize: 13, color: COLORS.muted, textAlign: 'center' },
  error: { fontSize: 12.5, fontWeight: '600', color: COLORS.danger, textAlign: 'center' },
  successBox: { backgroundColor: COLORS.accentSoft, padding: 12, borderRadius: RADIUS.md },
  successText: { fontSize: 12.5, color: COLORS.text, lineHeight: 18 },
  previewBox: { backgroundColor: COLORS.primarySoft, padding: 12, borderRadius: RADIUS.md, gap: 8 },
  previewTitle: { fontSize: 12, fontWeight: '700', color: COLORS.primaryDark },
  token: { fontSize: 11, color: COLORS.text, backgroundColor: COLORS.white, padding: 8, borderRadius: 8 },
  link: { fontSize: 13, fontWeight: '700', color: COLORS.muted },
});
