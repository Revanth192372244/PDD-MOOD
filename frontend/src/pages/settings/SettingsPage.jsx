import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Download, Save, ShieldCheck, Trash2 } from 'lucide-react';
import { Button, Card, Input, Modal } from '../../components/common';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { userService } from '../../services/userService';
import { downloadJsonFile, extractErrorMessage } from '../../utils/formatters';

function ToggleRow({ label, description, checked, onChange }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <div>
        <p className="text-sm font-semibold text-wellness-text">{label}</p>
        <p className="text-xs text-wellness-muted mt-0.5 leading-relaxed">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? 'bg-wellness-primary' : 'bg-slate-200'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full bg-white shadow transform transition-transform mt-0.5 ${
            checked ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsPage() {
  const { user, setUser, clearSession } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [prefs, setPrefs] = useState({
    daily_reminder_enabled: true,
    daily_reminder_time: '20:00',
    weekly_summary_email: true,
    wellness_insights_enabled: true,
    private_journal_lock: false,
    share_anonymous_analytics: false,
    theme: 'light',
    timezone: 'UTC',
  });
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (user?.preferences) {
      setPrefs((prev) => ({ ...prev, ...user.preferences }));
    }
  }, [user]);

  const handleSavePrefs = async () => {
    setSaving(true);
    try {
      const updated = await userService.updateProfile({ preferences: prefs });
      setUser(updated);
      toast.success('Preferences saved successfully.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save preferences.'));
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const data = await userService.exportData();
      const stamp = new Date().toISOString().slice(0, 10);
      downloadJsonFile(data, `serenepulse-export-${stamp}.json`);
      toast.success('Your personal data export has been downloaded.', 'Export ready');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Unable to export data.'));
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (deleteConfirmText !== 'DELETE') {
      toast.error('Please type DELETE to confirm permanent account deletion.');
      return;
    }
    setDeleting(true);
    try {
      await userService.deleteAccount({
        password: deletePassword,
        confirm_text: 'DELETE',
      });
      clearSession();
      toast.success('Your account and all personal records were permanently deleted.');
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not delete account. Verify your password.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-up max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-wellness-text tracking-tight">
          Settings & Privacy
        </h1>
        <p className="text-sm text-wellness-muted mt-1">
          Configure notifications, privacy controls, data exports, and account lifecycle.
        </p>
      </div>

      {/* Notification Preferences */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-wellness-primarySoft text-wellness-primary flex items-center justify-center">
            <Bell className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-wellness-text">Notifications</h2>
            <p className="text-xs text-wellness-muted">Gentle reminders tailored to your routine.</p>
          </div>
        </div>

        <div className="divide-y divide-wellness-border/60">
          <ToggleRow
            label="Daily mood check-in reminder"
            description="Store your preferred daily check-in reminder preference (ready for mobile push notifications)."
            checked={prefs.daily_reminder_enabled}
            onChange={(val) => setPrefs((p) => ({ ...p, daily_reminder_enabled: val }))}
          />
          {prefs.daily_reminder_enabled && (
            <div className="py-3 flex items-center justify-between gap-4">
              <label htmlFor="reminder-time" className="text-sm font-medium text-wellness-text">
                Preferred reminder time
              </label>
              <input
                id="reminder-time"
                type="time"
                value={prefs.daily_reminder_time}
                onChange={(e) => setPrefs((p) => ({ ...p, daily_reminder_time: e.target.value }))}
                className="rounded-xl border border-wellness-border bg-white px-3 py-1.5 text-sm"
              />
            </div>
          )}
          <ToggleRow
            label="Weekly wellness digest"
            description="Opt in to receive a summary of mood trends and streaks when email delivery is enabled."
            checked={prefs.weekly_summary_email}
            onChange={(val) => setPrefs((p) => ({ ...p, weekly_summary_email: val }))}
          />
          <ToggleRow
            label="Personalized wellness insights"
            description="Display data-driven sleep, stress, and activity insights on your dashboard."
            checked={prefs.wellness_insights_enabled}
            onChange={(val) => setPrefs((p) => ({ ...p, wellness_insights_enabled: val }))}
          />
        </div>
      </Card>

      {/* Privacy Settings */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-wellness-accentSoft text-wellness-accentDark flex items-center justify-center">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-wellness-text">Privacy & Data Controls</h2>
            <p className="text-xs text-wellness-muted">
              Your private journals are always restricted to your account.
            </p>
          </div>
        </div>

        <div className="divide-y divide-wellness-border/60">
          <ToggleRow
            label="Journal privacy lock flag"
            description="Signals the upcoming mobile app to require Face ID / fingerprint unlock for journals."
            checked={prefs.private_journal_lock}
            onChange={(val) => setPrefs((p) => ({ ...p, private_journal_lock: val }))}
          />
          <ToggleRow
            label="Allow anonymous research statistics"
            description="Opt-in preference for future anonymized research summaries. Journal text is never shared."
            checked={prefs.share_anonymous_analytics}
            onChange={(val) => setPrefs((p) => ({ ...p, share_anonymous_analytics: val }))}
          />
        </div>

        <div className="pt-2 flex justify-end">
          <Button icon={Save} onClick={handleSavePrefs} loading={saving}>
            Save Preferences
          </Button>
        </div>
      </Card>

      {/* Export Data */}
      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-wellness-text">Export Your Personal Data</h2>
          <p className="text-xs text-wellness-muted mt-1 leading-relaxed">
            Download a complete JSON copy of your profile, mood records, and private journal entries.
          </p>
        </div>
        <Button
          variant="secondary"
          icon={Download}
          onClick={handleExport}
          loading={exporting}
          className="shrink-0"
        >
          Export JSON
        </Button>
      </Card>

      {/* Danger Zone */}
      <Card className="border-red-200 bg-red-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-red-700">Delete Account</h2>
          <p className="text-xs text-red-600/80 mt-1 leading-relaxed">
            Permanently erase your account, all mood logs, journal reflections, and active sessions.
          </p>
        </div>
        <Button
          variant="danger"
          icon={Trash2}
          onClick={() => setDeleteModalOpen(true)}
          className="shrink-0"
        >
          Delete Account
        </Button>
      </Card>

      <Modal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Permanently Delete Account"
        subtitle="This action cannot be undone. Every mood record and journal entry will be erased."
      >
        <form onSubmit={handleDeleteAccount} className="space-y-4">
          <Input
            label="Confirm your password"
            type="password"
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
            required
          />
          <Input
            label='Type "DELETE" to confirm'
            type="text"
            placeholder="DELETE"
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              loading={deleting}
              disabled={deleteConfirmText !== 'DELETE'}
            >
              Permanently Delete
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
