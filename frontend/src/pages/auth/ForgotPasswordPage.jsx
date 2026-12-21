import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { Button, Card, Input, Logo } from '../../components/common';
import { authService } from '../../services/authService';
import { extractErrorMessage } from '../../utils/formatters';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await authService.forgotPassword(email.trim());
      setResult(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to process your request right now.'));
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
          <h1 className="text-2xl font-extrabold text-wellness-text">Forgot password?</h1>
          <p className="text-sm text-wellness-muted">
            Enter your account email to generate a single-use password reset token.
          </p>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-600">
            {error}
          </div>
        )}

        {result ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-wellness-accentSoft border border-wellness-accent/40 p-4 flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-wellness-accentDark shrink-0 mt-0.5" />
              <p className="text-xs text-wellness-text leading-relaxed">{result.message}</p>
            </div>

            {result.reset_token_preview && (
              <div className="rounded-2xl bg-wellness-primarySoft border border-wellness-primary/25 p-4 space-y-2">
                <p className="text-xs font-bold text-wellness-primaryDark">
                  Development Reset Token (non-production only)
                </p>
                <code className="block break-all text-[11px] bg-white rounded-xl p-2.5 border border-wellness-border text-wellness-text">
                  {result.reset_token_preview}
                </code>
                <Link
                  to={`/reset-password?token=${encodeURIComponent(result.reset_token_preview)}`}
                  className="inline-block text-xs font-bold text-wellness-primaryDark hover:underline"
                >
                  Continue to reset password →
                </Link>
              </div>
            )}

            <Link to="/reset-password">
              <Button variant="secondary" className="w-full">
                Enter Reset Token
              </Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email address"
              type="email"
              icon={Mail}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Button type="submit" className="w-full" size="lg" loading={submitting}>
              Request Reset Token
            </Button>
          </form>
        )}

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
