import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import WorkspaceLayout from '../../components/WorkspaceLayout';
import RoleAccessCheck from '../../components/RoleAccessCheck';
import { getPreferences, updatePreferences } from '../../api/resourceApi';
import { useAuth } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../utils/apiError';

const LANGUAGES = ['English', 'Telugu', 'Hindi', 'Tamil', 'Kannada', 'Malayalam', 'Marathi', 'Bengali'];

export default function PreferencesPage() {
  const { user, switchRole, activateRole } = useAuth();
  const navigate = useNavigate();
  const activeRole = user?.activeRole || user?.role || 'LEARNER';
  const hasLearnerRole = Array.isArray(user?.roles) ? user.roles.includes('LEARNER') : activeRole === 'LEARNER';
  const [form, setForm] = useState({
    preferredLanguage: user?.preferredLanguage || 'English',
    preferredDifficulty: '',
    preferredFormat: '',
    lowBandwidthOnly: false,
    requireCaptions: false,
    requireTranscripts: false,
    requireKeyboardNav: false,
    remindersEnabled: true,
    reminderTime: '19:00',
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (activeRole !== 'LEARNER') {
      return;
    }
    async function load() {
      try {
        const data = await getPreferences();
        setForm({
          preferredLanguage: data.preferredLanguage || 'English',
          preferredDifficulty: data.preferredDifficulty || '',
          preferredFormat: data.preferredFormat || '',
          lowBandwidthOnly: Boolean(data.lowBandwidthOnly),
          requireCaptions: Boolean(data.requireCaptions),
          requireTranscripts: Boolean(data.requireTranscripts),
          requireKeyboardNav: Boolean(data.requireKeyboardNav),
          remindersEnabled: Boolean(data.remindersEnabled),
          reminderTime: data.reminderTime || '19:00',
        });
      } catch (err) {
        setError(getApiErrorMessage(err, 'Could not load preferences.'));
      }
    }
    load();
  }, [activeRole]);

  async function handleGoLearnerPrefs() {
    setError('');
    try {
      if (hasLearnerRole) {
        await switchRole('LEARNER');
      } else {
        await activateRole('LEARNER', '', true);
      }
      navigate('/learner/preferences');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not open learner preferences.'));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await updatePreferences({
        ...form,
        preferredDifficulty: form.preferredDifficulty || null,
        preferredFormat: form.preferredFormat || null,
      });
      setMessage('Your language, accessibility, and reminder preferences were saved.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not save preferences.'));
    }
  }

  return (
    <WorkspaceLayout
      eyebrow="Personalization & Security"
      title="Profile & Learning Preferences"
      subtitle="Customize your preferred language, accessibility requirements, and study reminder settings."
    >
      {error && <div className="op-alert op-alert-danger" role="alert">{error}</div>}
      {message && <div className="op-alert op-alert-success" role="status">{message}</div>}

      {activeRole !== 'LEARNER' ? (
        <div className="op-card">
          <h2>Study & Accessibility Preferences</h2>
          <p className="op-muted-sm">
            Account language preference: <strong>{user?.preferredLanguage || 'English'}</strong>. Detailed study difficulty, format, accessibility filters, and daily reminder settings are configured inside your Learner workspace.
          </p>
          <button type="button" className="op-btn op-btn-primary op-btn-sm" onClick={handleGoLearnerPrefs}>
            {hasLearnerRole ? 'Switch to Learner Preferences' : 'Become a Learner to Configure Preferences'}
          </button>
        </div>
      ) : (
      <form className="op-panel" onSubmit={handleSubmit}>
        <h2>Learning & Accessibility Preferences</h2>
        <div className="op-filter-grid">
          <div className="op-field">
            <label htmlFor="pref-lang">Preferred language</label>
            <select id="pref-lang" className="op-input op-select" value={form.preferredLanguage} onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })}>
              {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div className="op-field">
            <label htmlFor="pref-diff">Preferred level</label>
            <select id="pref-diff" className="op-input op-select" value={form.preferredDifficulty} onChange={(e) => setForm({ ...form, preferredDifficulty: e.target.value })}>
              <option value="">Any level</option>
              <option value="BEGINNER">BEGINNER</option>
              <option value="INTERMEDIATE">INTERMEDIATE</option>
              <option value="ADVANCED">ADVANCED</option>
            </select>
          </div>
          <div className="op-field">
            <label htmlFor="pref-fmt">Preferred format</label>
            <select id="pref-fmt" className="op-input op-select" value={form.preferredFormat} onChange={(e) => setForm({ ...form, preferredFormat: e.target.value })}>
              <option value="">Any format</option>
              <option value="PDF">PDF</option>
              <option value="TEXT_TUTORIAL">TEXT TUTORIAL</option>
              <option value="VIDEO">VIDEO</option>
              <option value="ARTICLE">ARTICLE</option>
              <option value="PRACTICE">PRACTICE</option>
            </select>
          </div>
          <div className="op-field">
            <label htmlFor="pref-time">Daily reminder time</label>
            <input id="pref-time" type="time" className="op-input" value={form.reminderTime} onChange={(e) => setForm({ ...form, reminderTime: e.target.value })} />
          </div>
        </div>

        <div className="op-checkbox-row">
          <label><input type="checkbox" checked={form.lowBandwidthOnly} onChange={(e) => setForm({ ...form, lowBandwidthOnly: e.target.checked })} /> Prefer low-bandwidth materials</label>
          <label><input type="checkbox" checked={form.requireCaptions} onChange={(e) => setForm({ ...form, requireCaptions: e.target.checked })} /> Require captions</label>
          <label><input type="checkbox" checked={form.requireTranscripts} onChange={(e) => setForm({ ...form, requireTranscripts: e.target.checked })} /> Require transcripts</label>
          <label><input type="checkbox" checked={form.requireKeyboardNav} onChange={(e) => setForm({ ...form, requireKeyboardNav: e.target.checked })} /> Require keyboard navigation</label>
          <label><input type="checkbox" checked={form.remindersEnabled} onChange={(e) => setForm({ ...form, remindersEnabled: e.target.checked })} /> Enable study reminders</label>
        </div>

        <button type="submit" className="op-btn op-btn-primary op-btn-sm">Save Preferences</button>
      </form>
      )}

      <RoleAccessCheck />
    </WorkspaceLayout>
  );
}
