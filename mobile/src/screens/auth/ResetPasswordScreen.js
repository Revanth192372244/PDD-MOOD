import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authService } from '../../api/authService';
import { extractErrorMessage } from '../../utils/formatters';
import { COLORS, RADIUS } from '../../theme/theme';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Input } from '../../components/Input';
import { LogoMark } from '../../components/LogoMark';

export function ResetPasswordScreen({ navigation, route }) {
  const [token, setToken] = useState(route?.params?.token || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleReset = async () => {
    setError('');
    if (!token.trim()) {
      setError('Paste your password reset token.');
      return;
    }
    if (newPassword.length < 8 || !/[a-zA-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError('Password must be 8+ characters and include a letter and a number.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await authService.resetPassword({ token: token.trim(), new_password: newPassword });
      Alert.alert('Password Updated', 'Please sign in with your new password.', [
        { text: 'Sign in', onPress: () => navigation.navigate('Login') },
      ]);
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
            <LogoMark size={44} subtitle="Set New Password" />
          </View>
          <Card style={styles.card}>
            <Text style={styles.heading}>Reset password</Text>
            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Input
              label="Reset token"
              icon="key-outline"
              value={token}
              onChangeText={setToken}
              autoCapitalize="none"
              placeholder="Paste reset token"
            />
            <Input
              label="New password"
              icon="lock-closed-outline"
              secureTextEntry
              autoCapitalize="none"
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="8+ chars with a number"
            />
            <Input
              label="Confirm password"
              icon="lock-closed-outline"
              secureTextEntry
              autoCapitalize="none"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter password"
            />
            <Button title="Reset Password" onPress={handleReset} loading={loading} />
            <Pressable onPress={() => navigation.navigate('Login')} style={{ alignSelf: 'center' }}>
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
  error: { fontSize: 12.5, fontWeight: '600', color: COLORS.danger, textAlign: 'center' },
  link: { fontSize: 13, fontWeight: '700', color: COLORS.muted },
});
