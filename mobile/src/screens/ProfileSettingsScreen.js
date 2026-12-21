import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { userService } from '../api/userService';
import { getApiBaseUrl } from '../api/client';
import { formatDate } from '../utils/dateUtils';
import { extractErrorMessage, getInitials } from '../utils/formatters';
import { COLORS, RADIUS } from '../theme/theme';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { ServerUrlModal } from '../components/ServerUrlModal';

function PrefRow({ title, subtitle, value, onValueChange }) {
  return (
    <View style={styles.prefRow}>
      <View style={{ flex: 1, paddingRight: 10 }}>
        <Text style={styles.prefTitle}>{title}</Text>
        <Text style={styles.prefSub}>{subtitle}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ true: COLORS.primary, false: '#D8D8E6' }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

export function ProfileSettingsScreen() {
  const { user, setUser, logout, clearSession } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [profileImage, setProfileImage] = useState(user?.profile_image || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [prefs, setPrefs] = useState({
    daily_reminder_enabled: true,
    daily_reminder_time: '20:00',
    weekly_summary_email: true,
    wellness_insights_enabled: true,
    private_journal_lock: false,
    share_anonymous_analytics: false,
  });
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [serverOpen, setServerOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteText, setDeleteText] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setName(user?.name || '');
    setProfileImage(user?.profile_image || '');
    if (user?.preferences) {
      setPrefs((prev) => ({ ...prev, ...user.preferences }));
    }
  }, [user]);

  const handleSaveProfile = async () => {
    if (name.trim().length < 2) {
      Alert.alert('Invalid name', 'Name must be at least 2 characters.');
      return;
    }
    setSavingProfile(true);
    try {
      const updated = await userService.updateProfile({
        name: name.trim(),
        profile_image: profileImage.trim() || null,
      });
      setUser(updated);
      Alert.alert('Saved', 'Your profile has been updated.');
    } catch (err) {
      Alert.alert('Update failed', extractErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePrefs = async () => {
    setSavingPrefs(true);
    try {
      const updated = await userService.updateProfile({ preferences: prefs });
      setUser(updated);
      Alert.alert('Saved', 'Preferences synced to your account.');
    } catch (err) {
      Alert.alert('Update failed', extractErrorMessage(err));
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || newPassword.length < 8) {
      Alert.alert('Invalid password', 'Enter your current password and a new 8+ char password.');
      return;
    }
    setSavingPassword(true);
    try {
      await userService.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      Alert.alert('Password Changed', 'Other active sessions have been signed out.');
    } catch (err) {
      Alert.alert('Change failed', extractErrorMessage(err));
    } finally {
      setSavingPassword(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const data = await userService.exportData();
      const json = JSON.stringify(data, null, 2);
      if (Platform.OS === 'web') {
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `serenepulse-export-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        await Share.share({
          title: 'SerenePulse Personal Data Export',
          message: json,
        });
      }
    } catch (err) {
      Alert.alert('Export failed', extractErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteText !== 'DELETE') {
      Alert.alert('Confirmation required', 'Please type DELETE exactly.');
      return;
    }
    setDeleting(true);
    try {
      await userService.deleteAccount({
        password: deletePassword,
        confirm_text: 'DELETE',
      });
      setDeleteOpen(false);
      await clearSession();
      Alert.alert('Account Deleted', 'All your personal data has been permanently erased.');
    } catch (err) {
      Alert.alert('Delete failed', extractErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.pageTitle}>Profile &amp; Settings</Text>

        {/* User banner */}
        <LinearGradient colors={['#F1EEFE', '#ECF5FE', '#ECFAF3']} style={styles.banner}>
          <LinearGradient colors={['#8B7CF6', '#83BDF2', '#8ED6B5']} style={styles.avatar}>
            <Text style={styles.avatarText}>{getInitials(user?.name)}</Text>
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <Text style={styles.userName}>{user?.name}</Text>
            <Text style={styles.userEmail}>{user?.email}</Text>
            <Text style={styles.memberSince}>Member since {formatDate(user?.created_at)}</Text>
          </View>
        </LinearGradient>

        {/* Profile info */}
        <Card style={{ gap: 12 }}>
          <Text style={styles.sectionTitle}>Profile Information</Text>
          <Input label="Full name" icon="person-outline" value={name} onChangeText={setName} />
          <Input
            label="Profile image URL (optional)"
            icon="image-outline"
            autoCapitalize="none"
            value={profileImage}
            onChangeText={setProfileImage}
            placeholder="https://example.com/avatar.png"
          />
          <Button title="Save Profile" icon="save-outline" loading={savingProfile} onPress={handleSaveProfile} />
        </Card>

        {/* Preferences */}
        <Card style={{ gap: 10 }}>
          <Text style={styles.sectionTitle}>Notifications &amp; Privacy</Text>
          <PrefRow
            title="Daily check-in reminder"
            subtitle={`Preferred time: ${prefs.daily_reminder_time}`}
            value={prefs.daily_reminder_enabled}
            onValueChange={(v) => setPrefs((p) => ({ ...p, daily_reminder_enabled: v }))}
          />
          <PrefRow
            title="Weekly wellness digest"
            subtitle="Opt-in summary email preference"
            value={prefs.weekly_summary_email}
            onValueChange={(v) => setPrefs((p) => ({ ...p, weekly_summary_email: v }))}
          />
          <PrefRow
            title="Wellness insights"
            subtitle="Show data-driven pattern insights"
            value={prefs.wellness_insights_enabled}
            onValueChange={(v) => setPrefs((p) => ({ ...p, wellness_insights_enabled: v }))}
          />
          <PrefRow
            title="Journal privacy lock"
            subtitle="Biometric lock preference flag"
            value={prefs.private_journal_lock}
            onValueChange={(v) => setPrefs((p) => ({ ...p, private_journal_lock: v }))}
          />
          <PrefRow
            title="Anonymous research stats"
            subtitle="Journal text is never shared"
            value={prefs.share_anonymous_analytics}
            onValueChange={(v) => setPrefs((p) => ({ ...p, share_anonymous_analytics: v }))}
          />
          <Button title="Save Preferences" variant="soft" loading={savingPrefs} onPress={handleSavePrefs} />
        </Card>

        {/* Change Password */}
        <Card style={{ gap: 12 }}>
          <Text style={styles.sectionTitle}>Change Password</Text>
          <Input
            label="Current password"
            icon="lock-closed-outline"
            secureTextEntry
            autoCapitalize="none"
            value={currentPassword}
            onChangeText={setCurrentPassword}
          />
          <Input
            label="New password"
            icon="key-outline"
            secureTextEntry
            autoCapitalize="none"
            value={newPassword}
            onChangeText={setNewPassword}
            hint="8+ chars with at least one letter and number."
          />
          <Button
            title="Update Password"
            variant="secondary"
            loading={savingPassword}
            onPress={handleChangePassword}
          />
        </Card>

        {/* Backend & Export */}
        <Card style={{ gap: 10 }}>
          <Text style={styles.sectionTitle}>Connection &amp; Data</Text>
          <Pressable onPress={() => setServerOpen(true)} style={styles.serverRow}>
            <Ionicons name="server-outline" size={18} color={COLORS.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.prefTitle}>FastAPI Backend URL</Text>
              <Text style={styles.prefSub} numberOfLines={1}>{getApiBaseUrl()}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.subtle} />
          </Pressable>
          <Button
            title="Export Personal Data (JSON)"
            icon="download-outline"
            variant="secondary"
            loading={exporting}
            onPress={handleExport}
          />
        </Card>

        {/* Logout & Danger Zone */}
        <Button title="Log out" icon="log-out-outline" variant="secondary" onPress={logout} />

        <Card style={styles.dangerCard}>
          <Text style={styles.dangerTitle}>Delete Account</Text>
          <Text style={styles.dangerSub}>
            Permanently erase your account, mood logs, and private journals.
          </Text>
          <Button
            title="Delete Account"
            icon="trash-outline"
            variant="danger"
            onPress={() => {
              setDeletePassword('');
              setDeleteText('');
              setDeleteOpen(true);
            }}
          />
        </Card>
      </ScrollView>

      <ServerUrlModal visible={serverOpen} onClose={() => setServerOpen(false)} />

      <Modal visible={deleteOpen} transparent animationType="fade" onRequestClose={() => setDeleteOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionTitle}>Confirm Permanent Deletion</Text>
            <Text style={styles.prefSub}>
              Enter your password and type DELETE to erase everything.
            </Text>
            <Input
              label="Password"
              secureTextEntry
              autoCapitalize="none"
              value={deletePassword}
              onChangeText={setDeletePassword}
            />
            <Input
              label='Type "DELETE"'
              autoCapitalize="characters"
              value={deleteText}
              onChangeText={setDeleteText}
              placeholder="DELETE"
            />
            <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end' }}>
              <Button title="Cancel" variant="secondary" size="sm" onPress={() => setDeleteOpen(false)} />
              <Button
                title="Delete Forever"
                variant="danger"
                size="sm"
                loading={deleting}
                disabled={deleteText !== 'DELETE'}
                onPress={handleDeleteAccount}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, gap: 14, paddingBottom: 36 },
  pageTitle: { fontSize: 24, fontWeight: '800', color: COLORS.text },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: '#E1DCFB',
    padding: 16,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 22, fontWeight: '800', color: COLORS.white },
  userName: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  userEmail: { fontSize: 13, color: COLORS.muted, marginTop: 1 },
  memberSince: { fontSize: 11.5, color: COLORS.subtle, marginTop: 2 },
  sectionTitle: { fontSize: 15.5, fontWeight: '800', color: COLORS.text },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F0F8',
  },
  prefTitle: { fontSize: 13.5, fontWeight: '700', color: COLORS.text },
  prefSub: { fontSize: 11.5, color: COLORS.muted, marginTop: 2 },
  serverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.bg,
    borderRadius: RADIUS.md,
    padding: 12,
  },
  dangerCard: {
    borderColor: '#F7C9CF',
    backgroundColor: COLORS.dangerSoft,
    gap: 10,
  },
  dangerTitle: { fontSize: 15.5, fontWeight: '800', color: COLORS.danger },
  dangerSub: { fontSize: 12.5, color: '#9C3B47' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(31,32,48,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 20,
    gap: 12,
  },
});
