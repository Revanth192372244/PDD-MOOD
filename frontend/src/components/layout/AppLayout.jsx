import { useState } from 'react';
import { Menu } from 'lucide-react';
import { Logo } from '../common';
import { Sidebar } from './Sidebar';

export function AppLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-wellness-bg flex">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 h-16 bg-white/85 backdrop-blur-md border-b border-wellness-border/70 px-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="rounded-xl p-2 text-wellness-muted hover:text-wellness-text hover:bg-wellness-bg"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Logo to="/dashboard" size="sm" />
          <div className="w-9" />
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
