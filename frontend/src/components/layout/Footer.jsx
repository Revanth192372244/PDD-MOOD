import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { Logo } from '../common';

export function Footer() {
  return (
    <footer className="border-t border-wellness-border/80 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <Logo to="/" showTagline />
            <p className="text-sm text-wellness-muted max-w-sm leading-relaxed">
              A calm, privacy-first platform for daily mood tracking, reflective journaling, and emotional pattern analytics — engineered to seamlessly power web and future mobile experiences.
            </p>
            <div className="inline-flex items-center gap-2 text-xs font-medium text-wellness-accentDark bg-wellness-accentSoft px-3 py-1.5 rounded-full">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Private journals stay strictly isolated to your account
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-wellness-text mb-3">Platform</h4>
            <ul className="space-y-2 text-sm text-wellness-muted">
              <li>
                <a href="#benefits" className="hover:text-wellness-primary transition-colors">
                  Benefits
                </a>
              </li>
              <li>
                <a href="#features" className="hover:text-wellness-primary transition-colors">
                  Features
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-wellness-primary transition-colors">
                  How it works
                </a>
              </li>
              <li>
                <Link to="/register" className="hover:text-wellness-primary transition-colors">
                  Create account
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-wellness-text mb-3">Privacy & Security</h4>
            <ul className="space-y-2 text-sm text-wellness-muted">
              <li>Argon2id password hashing</li>
              <li>JWT + rotating refresh tokens</li>
              <li>Owner-only data isolation</li>
              <li>One-click JSON data export</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-wellness-border/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-wellness-muted">
          <p>© {new Date().getFullYear()} SerenePulse. Built for mental wellness & research readiness.</p>
          <p>
            SerenePulse is a self-reflection tool, not a substitute for professional medical advice.
          </p>
        </div>
      </div>
    </footer>
  );
}
