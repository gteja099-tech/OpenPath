import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  activateRoleFromRegistration,
  loginUser,
  registerUser,
  switchUserRole,
} from '../api/authApi';
import FullPageLoader from '../components/FullPageLoader';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage, getApiFieldErrors } from '../utils/apiError';
import { getRoleHome } from '../utils/roles';

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

const ROLE_OPTIONS = [
  { value: 'LEARNER', label: 'Learner' },
  { value: 'CONTRIBUTOR', label: 'Content Contributor' },
  { value: 'REVIEWER', label: 'Content Reviewer' },
];

const ROLE_ACTION_LABELS = {
  LEARNER: 'Learner',
  CONTRIBUTOR: 'Contributor',
  REVIEWER: 'Reviewer',
};

const ROLE_DESCRIPTIONS = {
  LEARNER: 'Discover resources, bookmark them, enroll in learning paths and track your progress.',
  CONTRIBUTOR: 'Submit resources with accessibility details and create learning paths.',
  REVIEWER: 'Review submitted resources, request changes, approve resources and view analytics. A single-use invitation code is required.',
};

const LANGUAGES = [
  'English',
  'Hindi',
  'Telugu',
  'Tamil',
  'Kannada',
  'Malayalam',
  'Marathi',
  'Bengali',
  'Gujarati',
  'Odia',
  'Punjabi',
  'Urdu',
  'Other',
];

export default function RegisterPage() {
  const { isAuthenticated, initializing, user, saveSession } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    role: 'LEARNER',
    invitationCode: '',
    preferredLanguage: 'English',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [existingAccountMode, setExistingAccountMode] = useState(false);
  const [alreadyRegisteredForRole, setAlreadyRegisteredForRole] = useState(false);
  const [continuingDashboard, setContinuingDashboard] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (initializing) {
    return <FullPageLoader label="Checking your session..." />;
  }

  // Already signed-in users go straight to their dashboard.
  if (isAuthenticated && user) {
    return <Navigate to={getRoleHome(user.role)} replace />;
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({ ...previous, [name]: value }));

    if (errors[name]) {
      setErrors((previous) => ({ ...previous, [name]: '' }));
    }
    if (serverError) {
      setServerError('');
      setAlreadyRegisteredForRole(false);
    }
  }

  function toggleExistingAccountMode() {
    setExistingAccountMode((prev) => !prev);
    setErrors({});
    setServerError('');
    setAlreadyRegisteredForRole(false);
  }

  function validate() {
    const nextErrors = {};
    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim();

    if (!existingAccountMode) {
      if (!trimmedName) {
        nextErrors.name = 'Full name is required.';
      } else if (trimmedName.length < 2) {
        nextErrors.name = 'Name must be at least 2 characters.';
      } else if (trimmedName.length > 100) {
        nextErrors.name = 'Name must be at most 100 characters.';
      }
    }

    if (!trimmedEmail) {
      nextErrors.email = 'Email is required.';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    if (form.role === 'REVIEWER' && !form.invitationCode.trim()) {
      nextErrors.invitationCode = 'An invitation code is required for reviewer accounts.';
    }

    if (!form.password) {
      nextErrors.password = 'Password is required.';
    } else if (!existingAccountMode && form.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    } else if (form.password.length > 72) {
      nextErrors.password = 'Password must be at most 72 characters.';
    }

    if (!existingAccountMode) {
      if (!form.confirmPassword) {
        nextErrors.confirmPassword = 'Please confirm your password.';
      } else if (form.confirmPassword !== form.password) {
        nextErrors.confirmPassword = 'Passwords do not match.';
      }
    }

    return nextErrors;
  }

  async function handleContinueToDashboard() {
    setContinuingDashboard(true);
    setServerError('');
    try {
      const loginData = await loginUser({
        email: form.email.trim(),
        password: form.password,
      });

      let latestData = loginData;
      saveSession(loginData.token, loginData.user);

      const active = loginData.user?.activeRole || loginData.user?.role;
      if (active !== form.role && Array.isArray(loginData.user?.roles) && loginData.user.roles.includes(form.role)) {
        latestData = await switchUserRole({ role: form.role });
      }

      const finalRole = latestData.user?.activeRole || latestData.user?.role || form.role;
      saveSession(latestData.token, latestData.user, `Signed in as ${ROLE_ACTION_LABELS[finalRole]}.`);
      navigate(getRoleHome(finalRole), { replace: true });
    } catch (error) {
      setAlreadyRegisteredForRole(false);
      setServerError(getApiErrorMessage(error, 'Could not open your dashboard. Please try again.'));
    } finally {
      setContinuingDashboard(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');
    setAlreadyRegisteredForRole(false);

    const validationErrors = validate();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSubmitting(true);

    try {
      let data;
      if (existingAccountMode) {
        const activatePayload = {
          email: form.email.trim(),
          role: form.role,
          password: form.password,
        };
        if (form.role === 'REVIEWER') {
          activatePayload.invitationCode = form.invitationCode.trim();
        }
        data = await activateRoleFromRegistration(activatePayload);
      } else {
        const payload = {
          name: form.name.trim(),
          email: form.email.trim(),
          role: form.role,
          preferredLanguage: form.preferredLanguage,
          password: form.password,
        };
        if (form.role === 'REVIEWER') {
          payload.invitationCode = form.invitationCode.trim();
        }
        data = await registerUser(payload);
      }

      if (data.token && data.user) {
        const activeRole = data.user.activeRole || data.user.role;
        saveSession(
          data.token,
          data.user,
          data.message || 'Account created successfully. Welcome to OpenPath!'
        );
        navigate(getRoleHome(activeRole), { replace: true });
      } else {
        navigate('/login', {
          replace: true,
          state: {
            registeredEmail: data.user?.email,
            registeredMessage: data.message,
          },
        });
      }
    } catch (error) {
      const message = getApiErrorMessage(error, 'Unable to complete registration. Please try again.');
      setServerError(message);

      const fieldErrors = getApiFieldErrors(error);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
      }
      if (error.response?.status === 409) {
        setAlreadyRegisteredForRole(true);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="op-auth-page">
      <div className="op-container">
        <div className="op-auth-shell">
          <div className="op-auth-form-panel">
            <span className="op-eyebrow">Get started</span>
            <h1>{existingAccountMode ? 'Activate an additional role' : 'Create your OpenPath account'}</h1>
            <p className="op-auth-intro">
              {existingAccountMode
                ? 'Verify your existing account password to unlock this role immediately.'
                : 'Choose your role, and you will enter your dashboard right away.'}
            </p>

            <div className="op-auth-note" style={{ marginTop: 0, marginBottom: '16px' }}>
              <i className="bi bi-info-circle" aria-hidden="true"></i>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span>
                  Already have an OpenPath account? Use your existing email and password to register for another role.
                </span>
                <div>
                  <button
                    type="button"
                    className="op-btn op-btn-outline op-btn-xs"
                    onClick={toggleExistingAccountMode}
                    aria-pressed={existingAccountMode}
                  >
                    {existingAccountMode
                      ? 'New user? Create a new account'
                      : `Activate ${ROLE_ACTION_LABELS[form.role]} Role with Existing Account`}
                  </button>
                </div>
              </div>
            </div>

            {serverError && (
              <div className="op-alert op-alert-danger op-alert-stack" role="alert">
                <div className="op-alert-row">
                  <i className="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
                  <span>{serverError}</span>
                </div>
                {alreadyRegisteredForRole && (
                  <div className="op-alert-actions">
                    <button
                      type="button"
                      className="op-btn op-btn-primary op-btn-sm"
                      disabled={continuingDashboard}
                      onClick={handleContinueToDashboard}
                    >
                      {continuingDashboard ? 'Opening dashboard...' : 'Continue to Dashboard'}
                    </button>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              {!existingAccountMode && (
                <div className="op-field">
                  <label htmlFor="register-name">Full name</label>
                  <input
                    id="register-name"
                    name="name"
                    type="text"
                    className={`op-input ${errors.name ? 'op-input-invalid' : ''}`}
                    placeholder="e.g. Asha Rao"
                    value={form.name}
                    onChange={handleChange}
                    autoComplete="name"
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'register-name-error' : undefined}
                  />
                  {errors.name && (
                    <p className="op-field-error" id="register-name-error">
                      <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
                      {errors.name}
                    </p>
                  )}
                </div>
              )}

              <div className="op-field">
                <label htmlFor="register-email">Email address</label>
                <input
                  id="register-email"
                  name="email"
                  type="email"
                  className={`op-input ${errors.email ? 'op-input-invalid' : ''}`}
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={handleChange}
                  autoComplete="email"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'register-email-error' : undefined}
                />
                {errors.email && (
                  <p className="op-field-error" id="register-email-error">
                    <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
                    {errors.email}
                  </p>
                )}
              </div>


              <div className="op-field">
                <label htmlFor="register-role">I am registering as</label>
                <select
                  id="register-role"
                  name="role"
                  className={`op-input op-select ${errors.role ? 'op-input-invalid' : ''}`}
                  value={form.role}
                  onChange={handleChange}
                  aria-describedby="register-role-hint"
                >
                  {ROLE_OPTIONS.map((option) => (
                    <option value={option.value} key={option.value}>{option.label}</option>
                  ))}
                </select>
                <p className="op-field-hint" id="register-role-hint">
                  {ROLE_DESCRIPTIONS[form.role]}
                </p>
                {errors.role && (
                  <p className="op-field-error">
                    <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
                    {errors.role}
                  </p>
                )}
              </div>

              {form.role === 'REVIEWER' && (
                <div className="op-field">
                  <label htmlFor="register-invitation-code">Reviewer invitation code</label>
                  <input
                    id="register-invitation-code"
                    name="invitationCode"
                    type="text"
                    className={`op-input ${errors.invitationCode ? 'op-input-invalid' : ''}`}
                    placeholder="Paste the single-use code from the project team"
                    value={form.invitationCode}
                    onChange={handleChange}
                    autoComplete="off"
                    spellCheck="false"
                    aria-invalid={Boolean(errors.invitationCode)}
                    aria-describedby={errors.invitationCode ? 'register-invitation-code-error' : 'register-invitation-code-hint'}
                  />
                  {errors.invitationCode ? (
                    <p className="op-field-error" id="register-invitation-code-error">
                      <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
                      {errors.invitationCode}
                    </p>
                  ) : (
                    <p className="op-field-hint" id="register-invitation-code-hint">
                      Each code expires and works only once. The server checks it when you submit.
                    </p>
                  )}
                </div>
              )}

              {!existingAccountMode && (
                <div className="op-field">
                  <label htmlFor="register-language">Preferred language</label>
                  <select
                    id="register-language"
                    name="preferredLanguage"
                    className={`op-input op-select ${errors.preferredLanguage ? 'op-input-invalid' : ''}`}
                    value={form.preferredLanguage}
                    onChange={handleChange}
                    aria-describedby="register-language-hint"
                  >
                    {LANGUAGES.map((language) => (
                      <option value={language} key={language}>{language}</option>
                    ))}
                  </select>
                  <p className="op-field-hint" id="register-language-hint">
                    Stored in your profile to personalise resource discovery in future modules.
                  </p>
                  {errors.preferredLanguage && (
                    <p className="op-field-error">
                      <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
                      {errors.preferredLanguage}
                    </p>
                  )}
                </div>
              )}

              <div className="op-field">
                <label htmlFor="register-password">
                  {existingAccountMode ? 'Existing account password' : 'Password'}
                </label>
                <div className="op-password-wrap">
                  <input
                    id="register-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    className={`op-input op-input-password ${errors.password ? 'op-input-invalid' : ''}`}
                    placeholder={existingAccountMode ? 'Enter your existing password' : 'At least 8 characters'}
                    value={form.password}
                    onChange={handleChange}
                    autoComplete={existingAccountMode ? 'current-password' : 'new-password'}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? 'register-password-error' : 'register-password-hint'}
                  />
                  <button
                    type="button"
                    className="op-password-toggle"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                  >
                    <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`} aria-hidden="true"></i>
                  </button>
                </div>
                {errors.password ? (
                  <p className="op-field-error" id="register-password-error">
                    <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
                    {errors.password}
                  </p>
                ) : (
                  <p className="op-field-hint" id="register-password-hint">
                    {existingAccountMode
                      ? 'Your existing profile name, password, and preferred language will be preserved.'
                      : 'Use 8 to 72 characters. Your password is hashed with BCrypt before it is stored.'}
                  </p>
                )}
              </div>

              {!existingAccountMode && (
                <div className="op-field">
                  <label htmlFor="register-confirm-password">Confirm password</label>
                  <input
                    id="register-confirm-password"
                    name="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    className={`op-input ${errors.confirmPassword ? 'op-input-invalid' : ''}`}
                    placeholder="Re-enter your password"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    autoComplete="new-password"
                    aria-invalid={Boolean(errors.confirmPassword)}
                    aria-describedby={errors.confirmPassword ? 'register-confirm-password-error' : undefined}
                  />
                  {errors.confirmPassword && (
                    <p className="op-field-error" id="register-confirm-password-error">
                      <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
                      {errors.confirmPassword}
                    </p>
                  )}
                </div>
              )}

              <button type="submit" className="op-btn op-btn-primary op-btn-lg op-btn-block" disabled={submitting}>
                {submitting ? (
                  <>
                    <span className="op-spinner op-spinner-sm" aria-hidden="true"></span>
                    {existingAccountMode ? 'Activating role...' : 'Creating account...'}
                  </>
                ) : (
                  <>
                    {existingAccountMode
                      ? `Activate ${ROLE_ACTION_LABELS[form.role]} Role`
                      : 'Create my account'}
                    <i className="bi bi-arrow-right" aria-hidden="true"></i>
                  </>
                )}
              </button>
            </form>

            <p className="op-auth-note">
              <i className="bi bi-info-circle" aria-hidden="true"></i>
              Learners and Contributors can register directly. Reviewers need a valid,
              single-use invitation code issued by the project team.
            </p>

            <p className="op-auth-switch">
              Already have an account? <Link to="/login">Sign in</Link>
            </p>
          </div>

          <aside className="op-auth-aside">
            <div>
              <span className="op-auth-kicker">Join OpenPath</span>
              <h2>Your goals. Your pace. Your path.</h2>
              <p>Create an account and start building your path.</p>
            </div>

            <ul className="op-auth-points">
              <li>
                <i className="bi bi-shield-lock" aria-hidden="true"></i>
                <span>Secure sign-in with JSON Web Token (JWT) authentication.</span>
              </li>
              <li>
                <i className="bi bi-fingerprint" aria-hidden="true"></i>
                <span>Passwords are protected with BCrypt hashing, never stored as plain text.</span>
              </li>
              <li>
                <i className="bi bi-person-badge" aria-hidden="true"></i>
                <span>A dashboard tailored to your role — Learner, Contributor, or Reviewer.</span>
              </li>
            </ul>

            <p className="op-auth-aside-foot">Inclusive Learning Access Platform</p>
          </aside>
        </div>
      </div>
    </section>
  );
}
