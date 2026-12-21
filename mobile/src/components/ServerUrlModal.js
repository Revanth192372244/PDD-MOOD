import React, { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getApiBaseUrl, getDefaultApiBaseUrl, setApiBaseUrl } from '../api/client';
import { authService } from '../api/authService';
import { COLORS, RADIUS } from '../theme/theme';
import { Button } from './Button';
import { Input } from './Input';

export function ServerUrlModal({ visible, onClose }) {
  const [url, setUrl] = useState(getApiBaseUrl());
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    if (visible) setUrl(getApiBaseUrl());
  }, [visible]);

  const handleSave = async () => {
    const cleaned = url.trim().replace(/\/+$/, '');
    if (!cleaned.startsWith('http://') && !cleaned.startsWith('https://')) {
      Alert.alert('Invalid URL', 'API URL must start with http:// or https:// and end with /api.');
      return;
    }
    await setApiBaseUrl(cleaned);
    setTesting(true);
    try {
      const health = await authService.checkHealth();
      Alert.alert(
        'Connected!',
        `Status: ${health.status}\nDatabase: ${health.database}\nURL: ${cleaned}`
      );
      onClose();
    } catch {
      Alert.alert(
        'URL Saved (Backend Unreachable)',
        'Could not reach /api/health yet. Ensure FastAPI is running with --host 0.0.0.0 --port 8000 on the same Wi-Fi network.'
      );
    } finally {
      setTesting(false);
    }
  };

  const resetDefault = async () => {
    const def = getDefaultApiBaseUrl();
    setUrl(def);
    await setApiBaseUrl(null);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.title}>FastAPI Server URL</Text>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={22} color={COLORS.muted} />
            </Pressable>
          </View>
          <Text style={styles.desc}>
            Point your mobile app at the same FastAPI backend serving the React web app:
            {'\n'}• Physical Phone (Wi-Fi): http://192.168.1.9:8000/api
            {'\n'}• Android Emulator: http://10.0.2.2:8000/api
            {'\n'}• iOS Simulator: http://localhost:8000/api
          </Text>
          <Input
            label="API Base URL"
            value={url}
            onChangeText={setUrl}
            autoCapitalize="none"
            autoCorrect={false}
            icon="server-outline"
            placeholder="http://192.168.1.9:8000/api"
          />
          <View style={styles.actions}>
            <Button title="Reset Default" variant="secondary" size="sm" onPress={resetDefault} />
            <Button title="Save & Test" size="sm" loading={testing} onPress={handleSave} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(31, 32, 48, 0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 20,
    gap: 14,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 17, fontWeight: '800', color: COLORS.text },
  desc: { fontSize: 12, color: COLORS.muted, lineHeight: 18 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
});
