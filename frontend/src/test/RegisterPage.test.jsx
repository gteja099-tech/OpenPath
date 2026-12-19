import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import RegisterPage from '../pages/RegisterPage';
import {
  activateRoleFromRegistration,
  loginUser,
  registerUser,
  switchUserRole,
} from '../api/authApi';

const mockSaveSession = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    isAuthenticated: false,
    initializing: false,
    user: null,
    saveSession: mockSaveSession,
  }),
}));

vi.mock('../api/authApi', () => ({
  registerUser: vi.fn(),
  activateRoleFromRegistration: vi.fn(),
  loginUser: vi.fn(),
  switchUserRole: vi.fn(),
}));

describe('RegisterPage', () => {
  beforeEach(() => {
    mockSaveSession.mockReset();
    registerUser.mockReset();
    activateRoleFromRegistration.mockReset();
    loginUser.mockReset();
    switchUserRole.mockReset();
  });

  it('offers Learner, Content Contributor and Content Reviewer roles', () => {
    render(<MemoryRouter><RegisterPage /></MemoryRouter>);
    const select = screen.getByLabelText(/i am registering as/i);
    const options = Array.from(select.options).map((option) => option.textContent);
    expect(options).toEqual(['Learner', 'Content Contributor', 'Content Reviewer']);
  });

  it('shows the invitation code field only for Content Reviewer', () => {
    render(<MemoryRouter><RegisterPage /></MemoryRouter>);
    const select = screen.getByLabelText(/i am registering as/i);

    expect(screen.queryByLabelText(/reviewer invitation code/i)).not.toBeInTheDocument();
    fireEvent.change(select, { target: { value: 'REVIEWER' } });
    expect(screen.getByLabelText(/reviewer invitation code/i)).toBeInTheDocument();
    fireEvent.change(select, { target: { value: 'CONTRIBUTOR' } });
    expect(screen.queryByLabelText(/reviewer invitation code/i)).not.toBeInTheDocument();
  });

  it('automatically saves the JWT session and redirects after new registration', async () => {
    registerUser.mockResolvedValue({
      message: 'Account created successfully. Welcome to OpenPath!',
      token: 'header.payload.signature',
      tokenType: 'Bearer',
      expiresInMs: 86400000,
      user: {
        id: 12,
        name: 'Asha Rao',
        email: 'asha@example.com',
        role: 'CONTRIBUTOR',
        activeRole: 'CONTRIBUTOR',
        roles: ['CONTRIBUTOR'],
        preferredLanguage: 'Telugu',
      },
    });

    render(
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/dashboard/contributor" element={<div>CONTRIBUTOR_HOME</div>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Asha Rao' } });
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'asha@example.com' } });
    fireEvent.change(screen.getByLabelText(/i am registering as/i), { target: { value: 'CONTRIBUTOR' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'StrongPass123' } });
    fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'StrongPass123' } });
    fireEvent.click(screen.getByRole('button', { name: /create my account/i }));

    await waitFor(() => {
      expect(mockSaveSession).toHaveBeenCalledWith(
        'header.payload.signature',
        expect.objectContaining({ role: 'CONTRIBUTOR', email: 'asha@example.com' }),
        'Account created successfully. Welcome to OpenPath!'
      );
      expect(screen.getByText('CONTRIBUTOR_HOME')).toBeInTheDocument();
    });
  });

  it('lets an existing user activate another role directly without creating a new password or leaving /register', async () => {
    activateRoleFromRegistration.mockResolvedValue({
      message: 'Contributor role activated successfully. You can now switch between your roles.',
      token: 'updated.jwt.token',
      tokenType: 'Bearer',
      expiresInMs: 86400000,
      user: {
        id: 1,
        name: 'Asha Rao',
        email: 'asha@example.com',
        role: 'CONTRIBUTOR',
        activeRole: 'CONTRIBUTOR',
        roles: ['LEARNER', 'CONTRIBUTOR'],
        preferredLanguage: 'Telugu',
      },
      existingAccountRoleActivated: true,
    });

    render(
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/dashboard/contributor" element={<div>CONTRIBUTOR_HOME</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(
      screen.getByText(/Already have an OpenPath account\? Use your existing email and password to register for another role\./i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Activate .* Role with Existing Account/i }));

    expect(screen.queryByLabelText(/full name/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/confirm password/i)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'asha@example.com' } });
    fireEvent.change(screen.getByLabelText(/i am registering as/i), { target: { value: 'CONTRIBUTOR' } });
    fireEvent.change(screen.getByLabelText(/existing account password/i), { target: { value: 'StrongPass123' } });
    fireEvent.click(screen.getByRole('button', { name: /Activate Contributor Role/i }));

    await waitFor(() => {
      expect(activateRoleFromRegistration).toHaveBeenCalledWith({
        email: 'asha@example.com',
        role: 'CONTRIBUTOR',
        password: 'StrongPass123',
      });
      expect(mockSaveSession).toHaveBeenCalledWith(
        'updated.jwt.token',
        expect.objectContaining({ activeRole: 'CONTRIBUTOR', roles: ['LEARNER', 'CONTRIBUTOR'] }),
        'Contributor role activated successfully. You can now switch between your roles.'
      );
      expect(screen.getByText('CONTRIBUTOR_HOME')).toBeInTheDocument();
    });
  });

  it('shows already-registered message once with Continue to Dashboard on 409 conflict', async () => {
    registerUser.mockRejectedValue({
      response: {
        status: 409,
        data: {
          message: 'You are already registered for this role.',
        },
      },
    });
    loginUser.mockResolvedValue({
      token: 'login.jwt.token',
      user: { id: 1, name: 'Asha Rao', email: 'asha@example.com', role: 'LEARNER', activeRole: 'LEARNER', roles: ['LEARNER'] },
    });

    render(
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/dashboard/learner" element={<div>LEARNER_HOME</div>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Asha Rao' } });
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'asha@example.com' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'StrongPass123' } });
    fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'StrongPass123' } });
    fireEvent.click(screen.getByRole('button', { name: /create my account/i }));

    await waitFor(() => {
      const alert = screen.getByRole('alert');
      expect(alert).toHaveTextContent(/You are already registered for this role\./i);
      expect(screen.getAllByText(/You are already registered for this role\./i)).toHaveLength(1);
    });

    fireEvent.click(within(screen.getByRole('alert')).getByRole('button', { name: /Continue to Dashboard/i }));

    await waitFor(() => {
      expect(screen.getByText('LEARNER_HOME')).toBeInTheDocument();
    });
  });

  it('displays credential errors once without duplicate field errors', async () => {
    registerUser.mockRejectedValue({
      response: {
        status: 401,
        data: {
          message: 'Invalid email or password.',
        },
      },
    });

    render(<MemoryRouter><RegisterPage /></MemoryRouter>);

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Asha Rao' } });
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'asha@example.com' } });
    fireEvent.change(screen.getByLabelText(/i am registering as/i), { target: { value: 'CONTRIBUTOR' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'WrongPassword' } });
    fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'WrongPassword' } });
    fireEvent.click(screen.getByRole('button', { name: /create my account/i }));

    await waitFor(() => {
      expect(screen.getAllByText(/Invalid email or password\./i)).toHaveLength(1);
    });
  });
});
