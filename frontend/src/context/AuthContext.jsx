import { createContext, useContext, useEffect, useState } from 'react';
import { activateUserRole, getCurrentUser, switchUserRole } from '../api/authApi';

const TOKEN_KEY = 'openpath_token';
const USER_KEY = 'openpath_user';
const WELCOME_KEY = 'openpath_welcome_msg';

const AuthContext = createContext(null);

function normalizeUserPayload(rawUser) {
  if (!rawUser) {
    return null;
  }
  const activeRole = rawUser.activeRole || rawUser.role || 'LEARNER';
  const roles = Array.isArray(rawUser.roles) && rawUser.roles.length > 0
    ? rawUser.roles
    : [activeRole];

  return {
    ...rawUser,
    role: activeRole,
    activeRole,
    roles,
  };
}

/**
 * Keeps the logged-in user, active role, activated roles, and JWT available across page refreshes.
 * - While a saved token is being verified on initial load, `initializing`
 *   stays true so ProtectedRoute shows a loader rather than flashing /login.
 * - Plaintext passwords are never stored in browser storage.
 */
export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem(USER_KEY);
    if (!savedUser) {
      return null;
    }
    try {
      return normalizeUserPayload(JSON.parse(savedUser));
    } catch {
      return null;
    }
  });
  const [welcomeMessage, setWelcomeMessage] = useState(
    () => sessionStorage.getItem(WELCOME_KEY) || ''
  );

  const [initializing, setInitializing] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  function saveSession(newToken, newUser, nextWelcomeMessage = '') {
    const normalizedUser = normalizeUserPayload(newUser);
    localStorage.setItem(TOKEN_KEY, newToken);
    localStorage.setItem(USER_KEY, JSON.stringify(normalizedUser));
    setToken(newToken);
    setUser(normalizedUser);
    if (nextWelcomeMessage) {
      sessionStorage.setItem(WELCOME_KEY, nextWelcomeMessage);
      setWelcomeMessage(nextWelcomeMessage);
    }
    return normalizedUser;
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(WELCOME_KEY);
    setToken(null);
    setUser(null);
    setWelcomeMessage('');
  }

  function dismissWelcome() {
    sessionStorage.removeItem(WELCOME_KEY);
    setWelcomeMessage('');
  }

  async function activateRole(targetRole, invitationCode = '', switchImmediately = true) {
    const payload = { role: targetRole };
    if (targetRole === 'REVIEWER' && invitationCode) {
      payload.invitationCode = invitationCode.trim();
    }

    const activated = await activateUserRole(payload);
    let latestData = activated;
    let statusMessage = activated.message;

    if (switchImmediately) {
      latestData = await switchUserRole({ role: targetRole });
      statusMessage = `${activated.message} Switched active role to ${formatRoleWord(targetRole)}.`;
    }

    const savedUser = saveSession(latestData.token, latestData.user, statusMessage);
    return { ...latestData, user: savedUser };
  }

  async function switchRole(targetRole) {
    const switched = await switchUserRole({ role: targetRole });
    const savedUser = saveSession(switched.token, switched.user, switched.message);
    return { ...switched, user: savedUser };
  }

  useEffect(() => {
    let cancelled = false;

    async function verifySavedSession() {
      const savedToken = localStorage.getItem(TOKEN_KEY);
      if (!savedToken) {
        setInitializing(false);
        return;
      }

      try {
        const freshUser = normalizeUserPayload(await getCurrentUser());
        if (!cancelled) {
          localStorage.setItem(USER_KEY, JSON.stringify(freshUser));
          setUser(freshUser);
        }
      } catch {
        if (!cancelled) {
          clearSession();
        }
      } finally {
        if (!cancelled) {
          setInitializing(false);
        }
      }
    }

    verifySavedSession();

    const handleSessionExpired = () => {
      if (!cancelled) {
        clearSession();
      }
    };

    const handleStorageSync = (event) => {
      if (event.key === TOKEN_KEY && !event.newValue) {
        clearSession();
      }
    };

    window.addEventListener('openpath:session-expired', handleSessionExpired);
    window.addEventListener('storage', handleStorageSync);
    return () => {
      cancelled = true;
      window.removeEventListener('openpath:session-expired', handleSessionExpired);
      window.removeEventListener('storage', handleStorageSync);
    };
  }, []);

  const value = {
    token,
    user,
    initializing,
    isAuthenticated: Boolean(token && user),
    welcomeMessage,
    saveSession,
    clearSession,
    logout: clearSession,
    dismissWelcome,
    activateRole,
    switchRole,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function formatRoleWord(role) {
  if (!role) return '';
  return role.charAt(0) + role.slice(1).toLowerCase();
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
