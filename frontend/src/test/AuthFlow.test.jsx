import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';

describe('Authentication Flows', () => {
  it('submits login credentials through AuthContext', async () => {
    const loginMock = vi.fn().mockResolvedValue({ id: '1', name: 'Maya', email: 'maya@example.com' });
    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthContext.Provider
            value={{
              user: null,
              loading: false,
              isAuthenticated: false,
              login: loginMock,
              register: vi.fn(),
              logout: vi.fn(),
            }}
          >
            <LoginPage />
          </AuthContext.Provider>
        </ToastProvider>
      </MemoryRouter>
    );

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/Email address/i), 'maya@example.com');
    await user.type(screen.getByLabelText(/^Password$/i), 'Password123');
    await user.click(screen.getByRole('button', { name: /Sign in/i }));

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith({
        email: 'maya@example.com',
        password: 'Password123',
      });
    });
  });

  it('validates password confirmation on registration', async () => {
    const registerMock = vi.fn();
    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthContext.Provider
            value={{
              user: null,
              loading: false,
              isAuthenticated: false,
              login: vi.fn(),
              register: registerMock,
              logout: vi.fn(),
            }}
          >
            <RegisterPage />
          </AuthContext.Provider>
        </ToastProvider>
      </MemoryRouter>
    );

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/Full name/i), 'Alex Rivera');
    await user.type(screen.getByLabelText(/Email address/i), 'alex@example.com');
    await user.type(screen.getByLabelText(/^Password$/i), 'Password123');
    await user.type(screen.getByLabelText(/Confirm password/i), 'Different123');
    await user.click(screen.getByRole('button', { name: /Create Account/i }));

    expect(await screen.findByText(/Passwords do not match/i)).toBeInTheDocument();
    expect(registerMock).not.toHaveBeenCalled();
  });
});
