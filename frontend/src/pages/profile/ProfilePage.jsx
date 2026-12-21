import { useEffect, useState } from 'react';
import { Image, KeyRound, Mail, Save, User } from 'lucide-react';
import { Button, Card, Input } from '../../components/common';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { userService } from '../../services/userService';
import { formatDate } from '../../utils/dateUtils';
import { extractErrorMessage, getInitials } from '../../utils/formatters';

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const toast = useToast();

  const [name, setName] = useState(user?.name || '');
  const [profileImage, setProfileImage] = useState(user?.profile_image || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    setName(user?.name || '');
    setProfileImage(user?.profile_image || '');
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error('Name must be at least 2 characters.');
      return;
    }
    setSavingProfile(true);
    try {
      const updated = await userService.updateProfile({
        name: name.trim(),
        profile_image: profileImage.trim() || null,
      });
      setUser(updated);
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Unable to update profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8 || !/[a-zA-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
      toast.error('New password must be at least 8 characters and include a letter and a number.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match.');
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
      setConfirmPassword('');
      toast.success('Password changed. Other sessions have been signed out.', 'Password updated');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not change password.'));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-up max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-wellness-text tracking-tight">
          Profile
        </h1>
        <p className="text-sm text-wellness-muted mt-1">
          Manage your personal details and keep your account password secure.
        </p>
      </div>

      {/* Overview Card */}
      <Card className="flex flex-col sm:flex-row items-start sm:items-center gap-5 bg-wellness-soft border-wellness-primary/20">
        {user?.profile_image ? (
          <img
            src={user.profile_image}
            alt={user.name}
            className="h-20 w-20 rounded-2xl object-cover border-2 border-white shadow-md shrink-0"
          />
        ) : (
          <div className="h-20 w-20 rounded-2xl bg-wellness-gradient text-white text-2xl font-extrabold flex items-center justify-center shadow-soft shrink-0">
            {getInitials(user?.name)}
          </div>
        )}
        <div className="space-y-1 min-w-0">
          <h2 className="text-xl font-extrabold text-wellness-text truncate">{user?.name}</h2>
          <p className="text-sm text-wellness-muted inline-flex items-center gap-1.5">
            <Mail className="h-4 w-4" aria-hidden="true" />
            {user?.email}
          </p>
          <p className="text-xs text-wellness-muted">
            Member since {formatDate(user?.created_at)}
          </p>
        </div>
      </Card>

      {/* Edit Profile */}
      <Card className="space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-wellness-primarySoft text-wellness-primary flex items-center justify-center">
            <User className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-wellness-text">Profile Information</h2>
            <p className="text-xs text-wellness-muted">Update your display name and avatar URL.</p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <Input
            label="Full name"
            icon={User}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            label="Profile image URL (optional)"
            icon={Image}
            type="url"
            placeholder="https://example.com/avatar.png"
            value={profileImage}
            onChange={(e) => setProfileImage(e.target.value)}
            hint="Use a direct HTTPS image link, or leave empty to show your initials."
          />
          <div className="flex justify-end">
            <Button type="submit" icon={Save} loading={savingProfile}>
              Save Profile
            </Button>
          </div>
        </form>
      </Card>

      {/* Change Password */}
      <Card className="space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-wellness-secondarySoft text-[#2F75B5] flex items-center justify-center">
            <KeyRound className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-wellness-text">Change Password</h2>
            <p className="text-xs text-wellness-muted">
              Updating your password automatically revokes other active sessions.
            </p>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-4">
          <Input
            label="Current password"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="New password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              hint="8+ chars, include letter & number."
              required
            />
            <Input
              label="Confirm new password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" variant="secondary" icon={KeyRound} loading={savingPassword}>
              Update Password
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
