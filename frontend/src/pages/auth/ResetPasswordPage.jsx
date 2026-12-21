import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, KeyRound, Lock } from 'lucide-react';
import { Button, Card, Input, Logo } from '../../components/common';
import { authService } from '../../services/authService';
import { useToast } from '../../hooks/useToast';
import { extractErrorMessage } from '../../utils/formatters';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [token, setToken] = useState(searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 8 || !/[a-zA-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError('Password must be at least 8 characters and include a letter and a number.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await authService.resetPassword({ token: token.trim(), new_password: newPassword });
      toast.success('Password updated! Please sign in with your new password.', 'Password reset');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to reset password. Check your token.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-wellness-hero flex flex-col items-center justify-center px-4 py-10">
      <div className="mb-8">
        <Logo to="/" size="lg" showTagline />
      </div>

      <Card className="w-full max-w-md p-6 sm:p-8 space-y-6 animate-fade-up">
        <div className="text-center space-y-1.5">
          <h1 className="text-2xl font-extrabold text-wellness-text">Set a new password</h1>
          <p className="text-sm text-wellness-muted">
            Paste your reset token and choose a new secure password.
          </p>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Reset token"
            type="text"
            icon={KeyRound}
            placeholder="Paste your reset token"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            required
          />

          <Input
            label="New password"
            type="password"
            icon={Lock}
            placeholder="At least 8 characters with a number"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />

          <Input
            label="Confirm new password"
            type="password"
            icon={Lock}
            placeholder="Re-enter your new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />

          <Button type="submit" className="w-full" size="lg" loading={submitting}>
            Reset Password
          </Button>
        </form>

        <Link
          to="/login"
          className="inline-flex items-center justify-center gap-1.5 w-full text-sm font-semibold text-wellness-muted hover:text-wellness-text"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to sign in
        </Link>
      </Card>
    </div>
  );
}
