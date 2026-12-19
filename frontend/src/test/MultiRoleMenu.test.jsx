import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import WorkspaceLayout from '../components/WorkspaceLayout';

const mockUseAuth = vi.fn();
vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('../api/resourceApi', () => ({
  getUnreadNotificationCount: vi.fn().mockResolvedValue({ unreadCount: 0 }),
}));

describe('WorkspaceLayout multi-role profile dropdown', () => {
  it('shows only unowned activation options for a Learner', () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 1,
        name: 'Asha Rao',
        email: 'asha@example.com',
        role: 'LEARNER',
        activeRole: 'LEARNER',
        roles: ['LEARNER'],
      },
      welcomeMessage: '',
      dismissWelcome: vi.fn(),
      logout: vi.fn(),
      clearSession: vi.fn(),
      activateRole: vi.fn(),
      switchRole: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/dashboard/learner']}>
        <WorkspaceLayout title="Learner Home">Content</WorkspaceLayout>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /asha/i }));

    expect(screen.getByRole('menuitem', { name: /my profile/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /switch role/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /become a contributor/i })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /become a learner/i })).not.toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /become a reviewer/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /preferences/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /sign out/i })).toBeInTheDocument();
  });

  it('hides Contributor and Learner activation options once both are owned', () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 1,
        name: 'Asha Rao',
        email: 'asha@example.com',
        role: 'CONTRIBUTOR',
        activeRole: 'CONTRIBUTOR',
        roles: ['LEARNER', 'CONTRIBUTOR'],
      },
      welcomeMessage: '',
      dismissWelcome: vi.fn(),
      logout: vi.fn(),
      clearSession: vi.fn(),
      activateRole: vi.fn(),
      switchRole: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/dashboard/contributor']}>
        <WorkspaceLayout title="Contributor Home">Content</WorkspaceLayout>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /asha/i }));

    expect(screen.queryByRole('menuitem', { name: /become a contributor/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /become a learner/i })).not.toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /become a reviewer/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('menuitem', { name: /switch role/i }));
    expect(screen.getByRole('button', { name: /learner.*switch/i })).toBeInTheDocument();
  });
});
