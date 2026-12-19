import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  getPreferences,
  resetAccessibilityPreferences,
  updatePreferences,
} from '../api/resourceApi';
import { useAuth } from './AuthContext';

export const DEFAULT_A11Y_SETTINGS = {
  fontScale: 100,
  lineSpacing: 'NORMAL',
  letterSpacing: 'NORMAL',
  comfortableReading: false,
  dyslexiaFont: false,
  highContrast: false,
  colorTheme: 'LIGHT',
  reduceMotion: false,
};

const AccessibilityContext = createContext(null);

function storageKeyForUser(user) {
  return user?.id ? `openpath_a11y_${user.id}` : 'openpath_a11y_guest';
}

function applyRootAttributes(settings) {
  const root = document.documentElement;
  const scale = Number(settings.fontScale) || 100;
  root.style.setProperty('--op-a11y-scale', String(scale / 100));

  root.classList.toggle('op-a11y-dark', settings.colorTheme === 'DARK');
  root.classList.toggle('op-a11y-contrast', Boolean(settings.highContrast));
  root.classList.toggle('op-a11y-dyslexia', Boolean(settings.dyslexiaFont));
  root.classList.toggle('op-a11y-comfortable', Boolean(settings.comfortableReading));
  root.classList.toggle('op-a11y-reduce-motion', Boolean(settings.reduceMotion));

  root.dataset.lineSpacing = settings.lineSpacing || 'NORMAL';
  root.dataset.letterSpacing = settings.letterSpacing || 'NORMAL';
}

export function AccessibilityProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const [settings, setSettings] = useState(DEFAULT_A11Y_SETTINGS);
  const [panelOpen, setPanelOpen] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [fullPrefsCache, setFullPrefsCache] = useState(null);
  const [saving, setSaving] = useState(false);
  const announceTimer = useRef(null);
  const settingsRef = useRef(DEFAULT_A11Y_SETTINGS);

  const announce = useCallback((text) => {
    if (!text) return;
    if (announceTimer.current) clearTimeout(announceTimer.current);
    setAnnouncement('');
    announceTimer.current = setTimeout(() => setAnnouncement(text), 40);
  }, []);

  useEffect(() => {
    settingsRef.current = settings;
    applyRootAttributes(settings);
  }, [settings]);

  // Restore saved settings across page refresh, login, logout, and device changes
  useEffect(() => {
    let cancelled = false;
    const key = storageKeyForUser(user);

    try {
      const localRaw = localStorage.getItem(key);
      if (localRaw) {
        setSettings({ ...DEFAULT_A11Y_SETTINGS, ...JSON.parse(localRaw) });
      } else {
        setSettings(DEFAULT_A11Y_SETTINGS);
      }
    } catch {
      setSettings(DEFAULT_A11Y_SETTINGS);
    }

    async function loadServerPrefs() {
      const activeRole = user?.activeRole || user?.role;
      if (!isAuthenticated || activeRole !== 'LEARNER') {
        return;
      }
      try {
        const data = await getPreferences();
        if (cancelled) return;
        setFullPrefsCache(data);
        const serverSettings = {
          fontScale: data.fontScale || 100,
          lineSpacing: data.lineSpacing || 'NORMAL',
          letterSpacing: data.letterSpacing || 'NORMAL',
          comfortableReading: Boolean(data.comfortableReading),
          dyslexiaFont: Boolean(data.dyslexiaFont),
          highContrast: Boolean(data.highContrast),
          colorTheme: data.colorTheme || 'LIGHT',
          reduceMotion: Boolean(data.reduceMotion),
        };
        setSettings(serverSettings);
        localStorage.setItem(key, JSON.stringify(serverSettings));
      } catch {
        // Non-blocking fallback to local cache if offline
      }
    }

    loadServerPrefs();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user?.id, user?.activeRole, user?.role]);

  async function updateSetting(patch, announceText = '') {
    const next = { ...settingsRef.current, ...patch };
    settingsRef.current = next;
    setSettings(next);
    localStorage.setItem(storageKeyForUser(user), JSON.stringify(next));
    if (announceText) announce(announceText);

    const activeRole = user?.activeRole || user?.role;
    if (!isAuthenticated || activeRole !== 'LEARNER') {
      return;
    }

    setSaving(true);
    try {
      const base = fullPrefsCache || {
        preferredLanguage: user?.preferredLanguage || 'English',
        preferredDifficulty: null,
        preferredFormat: null,
        lowBandwidthOnly: false,
        requireCaptions: false,
        requireTranscripts: false,
        requireKeyboardNav: false,
        remindersEnabled: true,
        reminderTime: '19:00',
      };
      const updated = await updatePreferences({
        preferredLanguage: base.preferredLanguage || user?.preferredLanguage || 'English',
        preferredDifficulty: base.preferredDifficulty || null,
        preferredFormat: base.preferredFormat || null,
        lowBandwidthOnly: Boolean(base.lowBandwidthOnly),
        requireCaptions: Boolean(base.requireCaptions),
        requireTranscripts: Boolean(base.requireTranscripts),
        requireKeyboardNav: Boolean(base.requireKeyboardNav),
        remindersEnabled: base.remindersEnabled !== undefined ? Boolean(base.remindersEnabled) : true,
        reminderTime: base.reminderTime || '19:00',
        ...next,
      });
      setFullPrefsCache(updated);
    } catch {
      // Keep optimistic UI state on temporary network error
    } finally {
      setSaving(false);
    }
  }

  async function resetSettings() {
    setSettings(DEFAULT_A11Y_SETTINGS);
    localStorage.setItem(storageKeyForUser(user), JSON.stringify(DEFAULT_A11Y_SETTINGS));
    announce('Accessibility reading settings reset to defaults.');

    const activeRole = user?.activeRole || user?.role;
    if (!isAuthenticated || activeRole !== 'LEARNER') {
      return;
    }
    setSaving(true);
    try {
      const resetRes = await resetAccessibilityPreferences();
      setFullPrefsCache(resetRes);
    } catch {
      // Safe fallback
    } finally {
      setSaving(false);
    }
  }

  return (
    <AccessibilityContext.Provider
      value={{
        settings,
        saving,
        panelOpen,
        setPanelOpen,
        updateSetting,
        resetSettings,
        announce,
      }}
    >
      {children}
      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    return {
      settings: DEFAULT_A11Y_SETTINGS,
      saving: false,
      panelOpen: false,
      setPanelOpen: () => {},
      updateSetting: () => {},
      resetSettings: () => {},
      announce: () => {},
    };
  }
  return ctx;
}
