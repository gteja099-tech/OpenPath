import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { getUnreadNotificationCount } from '../api/resourceApi';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../utils/apiError';
import { formatRole, getInitials, getRoleHome } from '../utils/roles';
import Logo from './Logo';

const LEARNER_SECTIONS = [
  {
    title: null,
    items: [
      { to: '/dashboard/learner', label: 'Dashboard', icon: 'bi-grid' },
    ],
  },
  {
    title: 'Learn',
    items: [
      { to: '/learner/explore', label: 'Explore Resources', icon: 'bi-compass' },
      { to: '/learner/paths', label: 'Learning Paths', icon: 'bi-signpost-split' },
      { to: '/learner/progress', label: 'My Progress', icon: 'bi-graph-up' },
      { to: '/learner/bookmarks', label: 'Bookmarks', icon: 'bi-bookmark' },
    ],
  },
  {
    title: 'Plan',
    items: [
      { to: '/learner/goals', label: 'Study Goals', icon: 'bi-bullseye' },
      { to: '/learner/tasks', label: 'Task Manager', icon: 'bi-check2-square' },
      { to: '/learner/calendar', label: 'Calendar & Heatmap', icon: 'bi-calendar3' },
    ],
  },
  {
    title: 'Connect',
    items: [
      { to: '/learner/community', label: 'Community Plans', icon: 'bi-people' },
      { to: '/learner/ai-companion', label: 'AI Companion', icon: 'bi-chat-square-text' },
    ],
  },
];

const CONTRIBUTOR_SECTIONS = [
  {
    title: null,
    items: [
      { to: '/dashboard/contributor', label: 'Dashboard', icon: 'bi-grid' },
    ],
  },
  {
    title: 'Create',
    items: [
      { to: '/contributor/add-resource', label: 'Add Resource', icon: 'bi-plus-square' },
      { to: '/contributor/submissions', label: 'My Resources', icon: 'bi-folder2-open' },
      { to: '/contributor/paths', label: 'Learning Paths', icon: 'bi-diagram-3' },
    ],
  },
  {
    title: 'Quality',
    items: [
      { to: '/contributor/accessibility-guide', label: 'Accessibility Guide', icon: 'bi-universal-access' },
      { to: '/contributor/feedback', label: 'Feedback & Ratings', icon: 'bi-chat-left-text' },
    ],
  },
];

const REVIEWER_SECTIONS = [
  {
    title: null,
    items: [
      { to: '/dashboard/reviewer', label: 'Dashboard', icon: 'bi-grid' },
    ],
  },
  {
    title: 'Review',
    items: [
      { to: '/reviewer/queue', label: 'Pending Queue', icon: 'bi-clipboard2-check' },
      { to: '/reviewer/decisions', label: 'Review History', icon: 'bi-clock-history' },
    ],
  },
  {
    title: 'Catalogue & Impact',
    items: [
      { to: '/reviewer/published', label: 'Published Resources', icon: 'bi-check2-square' },
      { to: '/reviewer/analytics', label: 'Reports & Analytics', icon: 'bi-bar-chart' },
      { to: '/reviewer/moderation', label: 'Moderation', icon: 'bi-flag' },
    ],
  },
];

function getSectionsForRole(role) {
  if (role === 'CONTRIBUTOR') return CONTRIBUTOR_SECTIONS;
  if (role === 'REVIEWER') return REVIEWER_SECTIONS;
  return LEARNER_SECTIONS;
}

/**
 * Full-width educational workspace shell:
 * - White 248px collapsible sidebar with all primary navigation visible on desktop
 * - Soft cream #FAF9F5 canvas with centered 1280px max content area
 * - Clean top bar with search, notifications bell, and user profile dropdown
 */
export default function WorkspaceLayout({
  eyebrow,
  title,
  subtitle,
  actions,
  hideHeader = false,
  children,
}) {
  const { user, welcomeMessage, dismissWelcome, logout, clearSession, activateRole, switchRole } = useAuth();
  const { setPanelOpen: setA11yPanelOpen } = useAccessibility();
  const location = useLocation();
  const navigate = useNavigate();

  const role = user?.activeRole || user?.role || 'LEARNER';
  const activatedRoles = Array.isArray(user?.roles) && user.roles.length > 0 ? user.roles : [role];
  const canBecomeContributor = !activatedRoles.includes('CONTRIBUTOR');
  const canBecomeLearner = !activatedRoles.includes('LEARNER');
  const canBecomeReviewer = !activatedRoles.includes('REVIEWER');

  const sections = getSectionsForRole(role);
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'Member';
  const capitalizedFirstName = firstName.charAt(0).toUpperCase() + firstName.slice(1);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [switchMenuOpen, setSwitchMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [globalQuery, setGlobalQuery] = useState('');
  const [roleBusy, setRoleBusy] = useState(false);
  const [roleError, setRoleError] = useState('');
  const [activateModalRole, setActivateModalRole] = useState(null);
  const [invitationCode, setInvitationCode] = useState('');

  const profileMenuRef = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
    setSwitchMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    let active = true;
    async function loadUnread() {
      if (!user) return;
      try {
        const res = await getUnreadNotificationCount();
        if (active && typeof res?.unreadCount === 'number') {
          setUnreadCount(res.unreadCount);
        }
      } catch {
        // Non-blocking badge check
      }
    }
    loadUnread();
    return () => { active = false; };
  }, [user, location.pathname]);

  useEffect(() => {
    function handleOutside(event) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    }
    function handleEscape(event) {
      if (event.key === 'Escape') {
        setProfileOpen(false);
        setSwitchMenuOpen(false);
        setMobileOpen(false);
        setActivateModalRole(null);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const homePath = getRoleHome(role);
  const notificationsPath = role === 'LEARNER'
    ? '/learner/notifications'
    : role === 'CONTRIBUTOR'
      ? '/contributor/feedback'
      : '/reviewer/queue';
  const settingsPath = role === 'LEARNER' ? '/learner/preferences' : '/preferences';

  function handleLogout() {
    (logout || clearSession)?.();
    navigate('/login', { replace: true });
  }

  function openActivateModal(targetRole) {
    setProfileOpen(false);
    setSwitchMenuOpen(false);
    setRoleError('');
    setInvitationCode('');
    setActivateModalRole(targetRole);
  }

  async function handleSwitchRole(targetRole) {
    if (!switchRole || targetRole === role || roleBusy) {
      return;
    }
    setRoleBusy(true);
    setRoleError('');
    try {
      await switchRole(targetRole);
      setProfileOpen(false);
      setSwitchMenuOpen(false);
      navigate(getRoleHome(targetRole));
    } catch (err) {
      setRoleError(getApiErrorMessage(err, 'Could not switch role.'));
    } finally {
      setRoleBusy(false);
    }
  }

  async function handleConfirmActivate(switchImmediately) {
    if (!activateRole || !activateModalRole || roleBusy) {
      return;
    }
    if (activateModalRole === 'REVIEWER' && !invitationCode.trim()) {
      setRoleError('A reviewer invitation code is required.');
      return;
    }
    setRoleBusy(true);
    setRoleError('');
    try {
      const target = activateModalRole;
      await activateRole(target, invitationCode, switchImmediately);
      setActivateModalRole(null);
      setInvitationCode('');
      if (switchImmediately) {
        navigate(getRoleHome(target));
      }
    } catch (err) {
      setRoleError(getApiErrorMessage(err, 'Could not activate role.'));
    } finally {
      setRoleBusy(false);
    }
  }

  function handleGlobalSearch(e) {
    e.preventDefault();
    const trimmed = globalQuery.trim();
    if (role === 'LEARNER') {
      navigate(trimmed ? `/learner/explore?q=${encodeURIComponent(trimmed)}` : '/learner/explore');
    } else if (role === 'CONTRIBUTOR') {
      navigate('/contributor/submissions');
    } else {
      navigate('/reviewer/published');
    }
  }

  return (
    <div className={`op-shell ${collapsed ? 'op-shell-collapsed' : ''}`}>
      {mobileOpen && (
        <div
          className="op-shell-backdrop"
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        id="op-workspace-sidebar"
        className={`op-shell-sidebar ${mobileOpen ? 'op-shell-sidebar-open' : ''}`}
        aria-label="Workspace navigation"
      >
        <div className="op-shell-sidebar-head">
          <Logo to={homePath} />
          <button
            type="button"
            className="op-shell-close-mobile"
            aria-label="Close navigation sidebar"
            onClick={() => setMobileOpen(false)}
          >
            <i className="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>

        <nav className="op-shell-nav" aria-label="Primary navigation">
          {sections.map((section, idx) => (
            <div key={section.title || `top-${idx}`} className="op-shell-section">
              {section.title && (
                <div className="op-shell-section-label">{section.title}</div>
              )}
              {section.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) => `op-shell-link ${isActive ? 'op-shell-link-active' : ''}`}
                >
                  <i className={`bi ${item.icon}`} aria-hidden="true"></i>
                  <span className="op-shell-link-label">{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="op-shell-sidebar-foot">
          {role === 'LEARNER' ? (
            <NavLink
              to="/learner/preferences"
              title={collapsed ? 'Settings' : undefined}
              className={({ isActive }) => `op-shell-link ${isActive ? 'op-shell-link-active' : ''}`}
            >
              <i className="bi bi-gear" aria-hidden="true"></i>
              <span className="op-shell-link-label">Settings</span>
            </NavLink>
          ) : (
            <button
              type="button"
              className="op-shell-link op-shell-signout"
              title={collapsed ? 'Sign out' : undefined}
              onClick={handleLogout}
            >
              <i className="bi bi-box-arrow-right" aria-hidden="true"></i>
              <span className="op-shell-link-label">Sign out</span>
            </button>
          )}
        </div>
      </aside>

      <div className="op-shell-body">
        <header className="op-shell-topbar">
          <div className="op-shell-topbar-left">
            <button
              type="button"
              className="op-topbar-icon-btn op-topbar-mobile-btn"
              aria-label="Open navigation sidebar"
              aria-expanded={mobileOpen}
              aria-controls="op-workspace-sidebar"
              onClick={() => setMobileOpen((open) => !open)}
            >
              <i className="bi bi-list" aria-hidden="true"></i>
            </button>

            <button
              type="button"
              className="op-topbar-icon-btn op-topbar-collapse-btn"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-pressed={collapsed}
              onClick={() => setCollapsed((c) => !c)}
            >
              <i className="bi bi-layout-sidebar" aria-hidden="true"></i>
            </button>

            {role === 'LEARNER' ? (
              <form className="op-topbar-search" onSubmit={handleGlobalSearch} role="search">
                <i className="bi bi-search" aria-hidden="true"></i>
                <label htmlFor="op-global-search" className="visually-hidden">Search resources and paths</label>
                <input
                  id="op-global-search"
                  type="search"
                  placeholder="Search resources and paths"
                  value={globalQuery}
                  onChange={(e) => setGlobalQuery(e.target.value)}
                />
              </form>
            ) : (
              <span className="op-topbar-role-label">
                {formatRole(role)} Workspace
              </span>
            )}
          </div>

          <div className="op-shell-topbar-right">
            <button
              type="button"
              className="op-topbar-icon-btn op-topbar-a11y-btn"
              aria-label="Open accessibility settings"
              title="Accessibility settings"
              onClick={() => setA11yPanelOpen(true)}
            >
              <i className="bi bi-universal-access-circle" aria-hidden="true"></i>
            </button>

            <Link
              to={notificationsPath}
              className="op-topbar-icon-btn op-topbar-bell"
              aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
            >
              <i className="bi bi-bell" aria-hidden="true"></i>
              {unreadCount > 0 && (
                <span className="op-topbar-dot" aria-hidden="true">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>

            <div className="op-profile-menu-wrap" ref={profileMenuRef}>
              <button
                type="button"
                className="op-profile-trigger"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                onClick={() => setProfileOpen((open) => !open)}
              >
                <span className="op-avatar op-avatar-sm" aria-hidden="true">{getInitials(user?.name)}</span>
                <span className="op-profile-trigger-copy">
                  <span className="op-profile-first-name">{capitalizedFirstName}</span>
                  <span className="op-role-pill">{formatRole(role)}</span>
                </span>
                <i className="bi bi-chevron-down op-profile-chevron" aria-hidden="true"></i>
              </button>

              {profileOpen && (
                <div className="op-profile-dropdown" role="menu">
                  <div className="op-profile-dropdown-head">
                    <div className="op-profile-dropdown-title-row">
                      <strong>{user?.name}</strong>
                      <span className="op-badge op-badge-teal">{formatRole(role)}</span>
                    </div>
                    <span>{user?.email}</span>
                  </div>

                  <Link to="/profile" className="op-profile-dropdown-item" role="menuitem">
                    <i className="bi bi-person" aria-hidden="true"></i>
                    <span>My Profile</span>
                  </Link>

                  <button
                    type="button"
                    className="op-profile-dropdown-item op-profile-dropdown-split"
                    role="menuitem"
                    aria-expanded={switchMenuOpen}
                    onClick={() => setSwitchMenuOpen((open) => !open)}
                  >
                    <span className="op-profile-item-left">
                      <i className="bi bi-arrow-left-right" aria-hidden="true"></i>
                      <span>Switch Role</span>
                    </span>
                    <i className={`bi ${switchMenuOpen ? 'bi-chevron-up' : 'bi-chevron-down'} op-profile-sub-chevron`} aria-hidden="true"></i>
                  </button>

                  {switchMenuOpen && (
                    <div className="op-role-switch-list" role="group" aria-label="Activated roles">
                      {activatedRoles.map((r) => {
                        const isActive = r === role;
                        return (
                          <button
                            key={r}
                            type="button"
                            className={`op-role-switch-option ${isActive ? 'op-role-switch-option-active' : ''}`}
                            disabled={isActive || roleBusy}
                            onClick={() => handleSwitchRole(r)}
                          >
                            <span>{formatRole(r)}</span>
                            <span className="op-role-switch-tag">{isActive ? 'Active' : 'Switch'}</span>
                          </button>
                        );
                      })}
                      {activatedRoles.length === 1 && (
                        <p className="op-role-switch-note">Activate another role below to switch.</p>
                      )}
                    </div>
                  )}

                  {canBecomeContributor && (
                    <button
                      type="button"
                      className="op-profile-dropdown-item"
                      role="menuitem"
                      onClick={() => openActivateModal('CONTRIBUTOR')}
                    >
                      <i className="bi bi-plus-circle" aria-hidden="true"></i>
                      <span>Become a Contributor</span>
                    </button>
                  )}

                  {canBecomeLearner && (
                    <button
                      type="button"
                      className="op-profile-dropdown-item"
                      role="menuitem"
                      onClick={() => openActivateModal('LEARNER')}
                    >
                      <i className="bi bi-book" aria-hidden="true"></i>
                      <span>Become a Learner</span>
                    </button>
                  )}

                  {canBecomeReviewer && (
                    <button
                      type="button"
                      className="op-profile-dropdown-item"
                      role="menuitem"
                      onClick={() => openActivateModal('REVIEWER')}
                    >
                      <i className="bi bi-shield-check" aria-hidden="true"></i>
                      <span>Become a Reviewer</span>
                    </button>
                  )}

                  <Link to={settingsPath} className="op-profile-dropdown-item" role="menuitem">
                    <i className="bi bi-sliders" aria-hidden="true"></i>
                    <span>Preferences</span>
                  </Link>

                  <div className="op-profile-dropdown-divider" role="separator" />

                  <button
                    type="button"
                    className="op-profile-dropdown-item op-profile-dropdown-danger"
                    role="menuitem"
                    onClick={handleLogout}
                  >
                    <i className="bi bi-box-arrow-right" aria-hidden="true"></i>
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="op-shell-main">
          <div className="op-shell-inner">
            {welcomeMessage && (
              <div className="op-welcome-toast" role="status">
                <div className="op-welcome-toast-copy">
                  <i className="bi bi-check-circle-fill" aria-hidden="true"></i>
                  <span>{welcomeMessage}</span>
                </div>
                <button
                  type="button"
                  className="op-welcome-toast-close"
                  aria-label="Dismiss welcome message"
                  onClick={dismissWelcome}
                >
                  <i className="bi bi-x-lg" aria-hidden="true"></i>
                </button>
              </div>
            )}

            {!hideHeader && title && (
              <div className="op-page-head">
                <div>
                  {eyebrow && <span className="op-page-eyebrow">{eyebrow}</span>}
                  <h1>{title}</h1>
                  {subtitle && <p className="op-page-sub">{subtitle}</p>}
                </div>
                {actions && <div className="op-page-actions">{actions}</div>}
              </div>
            )}

            {children}
          </div>
        </main>
      </div>

      {activateModalRole && (
        <div
          className="op-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="op-activate-role-title"
          onClick={() => !roleBusy && setActivateModalRole(null)}
        >
          <div className="op-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="op-modal-head">
              <h2 id="op-activate-role-title">Become a {formatRole(activateModalRole)}</h2>
              <button
                type="button"
                className="op-topbar-icon-btn"
                aria-label="Close role activation dialog"
                onClick={() => !roleBusy && setActivateModalRole(null)}
              >
                <i className="bi bi-x-lg" aria-hidden="true"></i>
              </button>
            </div>

            <p className="op-muted-sm">
              Your existing {formatRole(role)} role, learning progress, and submissions stay saved under <strong>{user?.email}</strong>. You can switch between activated roles anytime.
            </p>

            {activateModalRole === 'REVIEWER' && (
              <div className="op-field">
                <label htmlFor="op-activate-invite-code">Reviewer invitation code</label>
                <input
                  id="op-activate-invite-code"
                  type="text"
                  className="op-input"
                  placeholder="Paste your single-use reviewer invitation code"
                  value={invitationCode}
                  onChange={(e) => {
                    setInvitationCode(e.target.value);
                    if (roleError) setRoleError('');
                  }}
                />
                <p className="op-field-hint">
                  Issued by a trusted operator using <code>scripts/issue-reviewer-invite.sh</code>. Even with both Contributor and Reviewer roles, you cannot review your own submissions.
                </p>
              </div>
            )}

            {roleError && (
              <div className="op-alert op-alert-danger" role="alert">
                <i className="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
                <span>{roleError}</span>
              </div>
            )}

            <div className="op-modal-actions">
              <button
                type="button"
                className="op-btn op-btn-outline op-btn-sm"
                disabled={roleBusy}
                onClick={() => setActivateModalRole(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="op-btn op-btn-outline op-btn-sm"
                disabled={roleBusy}
                onClick={() => handleConfirmActivate(false)}
              >
                Activate Only
              </button>
              <button
                type="button"
                className="op-btn op-btn-primary op-btn-sm"
                disabled={roleBusy}
                onClick={() => handleConfirmActivate(true)}
              >
                {roleBusy ? 'Activating...' : `Activate & Switch to ${formatRole(activateModalRole)}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
