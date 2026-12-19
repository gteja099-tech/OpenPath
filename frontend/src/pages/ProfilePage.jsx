import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import WorkspaceLayout from '../components/WorkspaceLayout';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../utils/apiError';
import { formatDate, formatRole, getRoleHome } from '../utils/roles';

const ALL_ROLES = [
  {
    key: 'LEARNER',
    label: 'Learner',
    description: 'Discover resources, enroll in learning paths, manage study goals and tasks, and use the AI Companion.',
  },
  {
    key: 'CONTRIBUTOR',
    label: 'Content Contributor',
    description: 'Submit accessible educational resources, build learning paths, and track reviewer feedback.',
  },
  {
    key: 'REVIEWER',
    label: 'Content Reviewer',
    description: 'Verify accessibility checklists, approve or request corrections on resources, and export SDG analytics. Requires a single-use invitation code.',
  },
];

export default function ProfilePage() {
  const { user, activateRole, switchRole } = useAuth();
  const navigate = useNavigate();

  const activeRole = user?.activeRole || user?.role || 'LEARNER';
  const activatedRoles = Array.isArray(user?.roles) && user.roles.length > 0 ? user.roles : [activeRole];

  const [inviteCode, setInviteCode] = useState('');
  const [busyRole, setBusyRole] = useState('');
  const [error, setError] = useState('');

  async function handleSwitch(targetRole) {
    setError('');
    setBusyRole(targetRole);
    try {
      await switchRole(targetRole);
      navigate(getRoleHome(targetRole));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not switch role.'));
    } finally {
      setBusyRole('');
    }
  }

  async function handleActivate(targetRole, switchImmediately) {
    if (targetRole === 'REVIEWER' && !inviteCode.trim()) {
      setError('Please enter your single-use Reviewer invitation code.');
      return;
    }
    setError('');
    setBusyRole(targetRole);
    try {
      await activateRole(targetRole, inviteCode, switchImmediately);
      setInviteCode('');
      if (switchImmediately) {
        navigate(getRoleHome(targetRole));
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not activate role.'));
    } finally {
      setBusyRole('');
    }
  }

  return (
    <WorkspaceLayout
      eyebrow="Account & Roles"
      title="My Profile"
      subtitle="Manage your single OpenPath account, active workspace role, and activated permissions."
    >
      {error && (
        <div className="op-alert op-alert-danger" role="alert">
          <i className="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
          <span>{error}</span>
        </div>
      )}

      <div className="op-two-col">
        <section className="op-card op-profile-info-card">
          <div className="op-panel-head">
            <h2>Account Details</h2>
            <span className="op-badge op-badge-teal">Active: {formatRole(activeRole)}</span>
          </div>
          <ul className="op-simple-list">
            <li><strong>Name:</strong> {user?.name}</li>
            <li><strong>Email:</strong> {user?.email}</li>
            <li><strong>Preferred Language:</strong> {user?.preferredLanguage || 'English'}</li>
            <li><strong>Member Since:</strong> {formatDate(user?.createdAt)}</li>
            <li>
              <strong>Activated Roles ({activatedRoles.length}):</strong>{' '}
              {activatedRoles.map((r) => formatRole(r)).join(', ')}
            </li>
          </ul>
        </section>

        <section className="op-card op-profile-roles-card">
          <div className="op-panel-head">
            <h2>Multi-Role Access & Switching</h2>
          </div>
          <p className="op-muted-sm">
            Use one email and password across roles. All learning progress and contributor submissions remain intact when you switch.
          </p>

          <div className="op-role-list-stack">
            {ALL_ROLES.map((item) => {
              const hasRole = activatedRoles.includes(item.key);
              const isCurrent = activeRole === item.key;

              return (
                <article key={item.key} className="op-role-card-row">
                  <div className="op-role-card-copy">
                    <div className="op-role-card-title">
                      <strong>{item.label}</strong>
                      {isCurrent && <span className="op-badge op-badge-success">Active now</span>}
                      {!isCurrent && hasRole && <span className="op-badge op-badge-neutral">Activated</span>}
                    </div>
                    <p className="op-muted-sm">{item.description}</p>

                    {!hasRole && item.key === 'REVIEWER' && (
                      <div className="op-field op-mt-sm">
                        <label htmlFor="profile-reviewer-invite">Reviewer invitation code</label>
                        <input
                          id="profile-reviewer-invite"
                          type="text"
                          className="op-input"
                          placeholder="Paste single-use invitation code"
                          value={inviteCode}
                          onChange={(e) => {
                            setInviteCode(e.target.value);
                            if (error) setError('');
                          }}
                        />
                      </div>
                    )}
                  </div>

                  <div className="op-role-card-actions">
                    {isCurrent ? (
                      <button
                        type="button"
                        className="op-btn op-btn-outline op-btn-sm"
                        onClick={() => navigate(getRoleHome(item.key))}
                      >
                        Open Dashboard
                      </button>
                    ) : hasRole ? (
                      <button
                        type="button"
                        className="op-btn op-btn-primary op-btn-sm"
                        disabled={Boolean(busyRole)}
                        onClick={() => handleSwitch(item.key)}
                      >
                        {busyRole === item.key ? 'Switching...' : `Switch to ${item.label}`}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="op-btn op-btn-outline op-btn-sm"
                        disabled={Boolean(busyRole)}
                        onClick={() => handleActivate(item.key, true)}
                      >
                        {busyRole === item.key ? 'Activating...' : `Become ${item.key === 'LEARNER' ? 'a Learner' : item.key === 'CONTRIBUTOR' ? 'a Contributor' : 'a Reviewer'}`}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </WorkspaceLayout>
  );
}
