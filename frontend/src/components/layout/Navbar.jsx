import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { Button, Logo } from '../common';
import { useAuth } from '../../hooks/useAuth';

export function Navbar() {
  const { isAuthenticated } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-wellness-border/70">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Logo to="/" showTagline={false} />

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-wellness-muted">
          <a href="#benefits" className="hover:text-wellness-text transition-colors">
            Benefits
          </a>
          <a href="#features" className="hover:text-wellness-text transition-colors">
            Features
          </a>
          <a href="#how-it-works" className="hover:text-wellness-text transition-colors">
            How it works
          </a>
          <a href="#privacy" className="hover:text-wellness-text transition-colors">
            Privacy
          </a>
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          {isAuthenticated ? (
            <Link to="/dashboard">
              <Button size="sm">Open Dashboard</Button>
            </Link>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Log in
                </Button>
              </Link>
              <Link to="/register">
                <Button size="sm">Get Started</Button>
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="md:hidden rounded-xl p-2 text-wellness-muted hover:text-wellness-text hover:bg-wellness-bg"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-wellness-border/70 bg-white px-4 py-4 space-y-3 animate-fade-up">
          <div className="flex flex-col gap-2 text-sm font-medium text-wellness-muted">
            <a href="#benefits" onClick={() => setMenuOpen(false)} className="py-1.5 hover:text-wellness-text">
              Benefits
            </a>
            <a href="#features" onClick={() => setMenuOpen(false)} className="py-1.5 hover:text-wellness-text">
              Features
            </a>
            <a href="#how-it-works" onClick={() => setMenuOpen(false)} className="py-1.5 hover:text-wellness-text">
              How it works
            </a>
            <a href="#privacy" onClick={() => setMenuOpen(false)} className="py-1.5 hover:text-wellness-text">
              Privacy
            </a>
          </div>
          <div className="pt-2 border-t border-wellness-border/60 flex flex-col gap-2">
            {isAuthenticated ? (
              <Link to="/dashboard" onClick={() => setMenuOpen(false)}>
                <Button className="w-full">Open Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link to="/login" onClick={() => setMenuOpen(false)}>
                  <Button variant="secondary" className="w-full">
                    Log in
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setMenuOpen(false)}>
                  <Button className="w-full">Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
