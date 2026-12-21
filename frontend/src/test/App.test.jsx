import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { AppRoutes } from '../routes/AppRoutes';

function renderWithAuth(initialEntries = ['/'], authOverrides = {}) {
  const value = {
    user: null,
    setUser: vi.fn(),
    loading: false,
    isAuthenticated: false,
    register: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    refreshUser: vi.fn(),
    clearSession: vi.fn(),
    ...authOverrides,
  };

  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <ToastProvider>
        <AuthContext.Provider value={value}>
          <AppRoutes />
        </AuthContext.Provider>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('App Routing & Landing Page', () => {
  it('renders landing page hero, features, and CTAs for unauthenticated visitors', () => {
    renderWithAuth(['/']);
    expect(screen.getByText(/one mindful check-in/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Start Tracking Free/i })).toBeInTheDocument();
    expect(screen.getByText(/Private Personal Journal/i)).toBeInTheDocument();
    expect(screen.getByText(/Ready for Future Mobile Sync/i)).toBeInTheDocument();
  });

  it('redirects unauthenticated users away from protected routes to login', () => {
    renderWithAuth(['/dashboard']);
    expect(screen.getByRole('heading', { name: /Welcome back/i })).toBeInTheDocument();
  });
});
