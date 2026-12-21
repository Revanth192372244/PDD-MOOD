import { NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  LayoutDashboard,
  LogOut,
  Settings,
  SmilePlus,
  User,
  X,
} from 'lucide-react';
import { Logo } from '../common';
import { useAuth } from '../../hooks/useAuth';
import { getInitials } from '../../utils/formatters';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/moods', label: 'Mood Log', icon: SmilePlus },
  { to: '/journals', label: 'Journal', icon: BookOpen },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar({ mobileOpen, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navContent = (
    <div className="flex flex-col h-full bg-white border-r border-wellness-border/80">
      <div className="flex items-center justify-between px-5 h-16 border-b border-wellness-border/60">
        <Logo to="/dashboard" size="sm" showTagline />
        <button
          type="button"
          onClick={onClose}
          className="lg:hidden rounded-lg p-1.5 text-wellness-muted hover:text-wellness-text hover:bg-wellness-bg"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Main navigation">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => onClose?.()}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 ${
                isActive
                  ? 'bg-wellness-primarySoft text-wellness-primaryDark shadow-sm'
                  : 'text-wellness-muted hover:text-wellness-text hover:bg-wellness-bg'
              }`
            }
          >
            <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-wellness-border/60 space-y-2">
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-wellness-bg">
          {user?.profile_image ? (
            <img
              src={user.profile_image}
              alt={user.name}
              className="h-9 w-9 rounded-xl object-cover shrink-0 border border-wellness-border"
            />
          ) : (
            <div className="h-9 w-9 rounded-xl bg-wellness-gradient text-white text-xs font-bold flex items-center justify-center shrink-0">
              {getInitials(user?.name)}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-wellness-text truncate">{user?.name || 'User'}</p>
            <p className="text-xs text-wellness-muted truncate">{user?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-wellness-muted hover:text-red-600 hover:bg-red-50 transition-colors"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Log out
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{navContent}</aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#1F2030]/40 backdrop-blur-[2px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[82vw] h-full shadow-2xl">{navContent}</aside>
        </div>
      )}
    </>
  );
}
