import { useEffect, useRef } from 'react';
import { useAccessibility } from '../context/AccessibilityContext';

const LINE_SPACING_OPTIONS = [
  { value: 'COMPACT', label: 'Compact' },
  { value: 'NORMAL', label: 'Normal' },
  { value: 'RELAXED', label: 'Relaxed' },
  { value: 'LOOSE', label: 'Extra open' },
];

const LETTER_SPACING_OPTIONS = [
  { value: 'NORMAL', label: 'Normal' },
  { value: 'WIDE', label: 'Wide' },
  { value: 'WIDER', label: 'Extra wide' },
];

/**
 * Accessible slide-over dialog providing instant reading and visual customization
 * persisted to the Learner's MySQL preferences.
 */
export default function AccessibilityPanel() {
  const { settings, saving, panelOpen, setPanelOpen, updateSetting, resetSettings } = useAccessibility();
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (panelOpen) {
      closeBtnRef.current?.focus();
    }
    function handleKey(e) {
      if (e.key === 'Escape' && panelOpen) {
        setPanelOpen(false);
      }
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [panelOpen, setPanelOpen]);

  if (!panelOpen) {
    return null;
  }

  return (
    <div
      className="op-a11y-backdrop"
      role="presentation"
      onClick={() => setPanelOpen(false)}
    >
      <aside
        className="op-a11y-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="op-a11y-drawer-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="op-a11y-drawer-head">
          <div>
            <h2 id="op-a11y-drawer-title">Accessibility Settings</h2>
            <p className="op-muted-sm">
              Customize reading comfort, contrast, and motion. {saving ? 'Saving...' : 'Saved automatically.'}
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="op-topbar-icon-btn"
            aria-label="Close accessibility settings"
            onClick={() => setPanelOpen(false)}
          >
            <i className="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>

        <div className="op-a11y-section">
          <span className="op-a11y-label">Text size ({settings.fontScale}%)</span>
          <div className="op-a11y-btn-row">
            <button
              type="button"
              className="op-btn op-btn-outline op-btn-sm"
              aria-label="Decrease font size"
              disabled={settings.fontScale <= 85}
              onClick={() => {
                const next = Math.max(85, settings.fontScale - 10);
                updateSetting({ fontScale: next }, `Text size set to ${next} percent`);
              }}
            >
              A- Smaller
            </button>
            <button
              type="button"
              className="op-btn op-btn-outline op-btn-sm"
              aria-label="Reset font size to 100%"
              onClick={() => updateSetting({ fontScale: 100 }, 'Text size reset to 100 percent')}
            >
              100%
            </button>
            <button
              type="button"
              className="op-btn op-btn-outline op-btn-sm"
              aria-label="Increase font size"
              disabled={settings.fontScale >= 160}
              onClick={() => {
                const next = Math.min(160, settings.fontScale + 10);
                updateSetting({ fontScale: next }, `Text size set to ${next} percent`);
              }}
            >
              A+ Larger
            </button>
          </div>
        </div>

        <div className="op-a11y-section">
          <label htmlFor="a11y-line-spacing" className="op-a11y-label">Line spacing</label>
          <select
            id="a11y-line-spacing"
            className="op-input op-select"
            value={settings.lineSpacing}
            onChange={(e) => updateSetting({ lineSpacing: e.target.value }, `Line spacing set to ${e.target.value}`)}
          >
            {LINE_SPACING_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        <div className="op-a11y-section">
          <label htmlFor="a11y-letter-spacing" className="op-a11y-label">Letter spacing</label>
          <select
            id="a11y-letter-spacing"
            className="op-input op-select"
            value={settings.letterSpacing}
            onChange={(e) => updateSetting({ letterSpacing: e.target.value }, `Letter spacing set to ${e.target.value}`)}
          >
            {LETTER_SPACING_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        <div className="op-a11y-toggles">
          <label className="op-a11y-toggle-row">
            <input
              type="checkbox"
              checked={settings.comfortableReading}
              onChange={(e) => updateSetting(
                { comfortableReading: e.target.checked },
                `Comfortable reading mode ${e.target.checked ? 'enabled' : 'disabled'}`
              )}
            />
            <span>Comfortable reading width & padding</span>
          </label>

          <label className="op-a11y-toggle-row">
            <input
              type="checkbox"
              checked={settings.dyslexiaFont}
              onChange={(e) => updateSetting(
                { dyslexiaFont: e.target.checked },
                `Dyslexia-friendly font ${e.target.checked ? 'enabled' : 'disabled'}`
              )}
            />
            <span>Dyslexia-friendly open-letter spacing font</span>
          </label>

          <label className="op-a11y-toggle-row">
            <input
              type="checkbox"
              checked={settings.highContrast}
              onChange={(e) => updateSetting(
                { highContrast: e.target.checked },
                `High contrast mode ${e.target.checked ? 'enabled' : 'disabled'}`
              )}
            />
            <span>High contrast borders & focus outlines</span>
          </label>

          <label className="op-a11y-toggle-row">
            <input
              type="checkbox"
              checked={settings.colorTheme === 'DARK'}
              onChange={(e) => updateSetting(
                { colorTheme: e.target.checked ? 'DARK' : 'LIGHT' },
                `${e.target.checked ? 'Dark' : 'Light'} theme activated`
              )}
            />
            <span>Dark reading theme</span>
          </label>

          <label className="op-a11y-toggle-row">
            <input
              type="checkbox"
              checked={settings.reduceMotion}
              onChange={(e) => updateSetting(
                { reduceMotion: e.target.checked },
                `Reduce motion ${e.target.checked ? 'enabled' : 'disabled'}`
              )}
            />
            <span>Reduce animations & motion</span>
          </label>
        </div>

        <div className="op-a11y-drawer-foot">
          <button
            type="button"
            className="op-btn op-btn-outline op-btn-sm"
            onClick={resetSettings}
          >
            Reset Accessibility Settings
          </button>
        </div>
      </aside>
    </div>
  );
}
