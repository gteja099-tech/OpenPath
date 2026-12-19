import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { loginUser } from '../api/authApi';
import FullPageLoader from '../components/FullPageLoader';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage, getApiFieldErrors } from '../utils/apiError';
import { getRoleHome } from '../utils/roles';

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

export default function LoginPage() {
  const { isAuthenticated, initializing, user, saveSession } = useAuth();
  const location = useLocation();

  const [form, setForm] = useState({
    email: location.state?.registeredEmail || '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMessage] = useState(
    location.state?.registeredMessage ||
      (location.state?.multiRoleHint
        ? 'Sign in with your password to activate an additional role from your profile menu.'
        : '')
  );
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (initializing) {
    return <FullPageLoader label="Restoring your session..." />;
  }

  // If already signed in, go straight to the correct dashboard.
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
    }
  }

  function validate() {
    const nextErrors = {};

    if (!form.email.trim()) {
      nextErrors.email = 'Email is required.';
    } else if (!EMAIL_PATTERN.test(form.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    if (!form.password) {
      nextErrors.password = 'Password is required.';
    }

    return nextErrors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');

    const validationErrors = validate();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSubmitting(true);

    try {
      const data = await loginUser({
        email: form.email.trim(),
        password: form.password,
      });

      // Save JWT + user. AuthContext re-renders and the redirect above sends us to the role dashboard.
      saveSession(data.token, data.user);
    } catch (error) {
      setServerError(getApiErrorMessage(error, 'Unable to sign in. Please try again.'));
      const fieldErrors = getApiFieldErrors(error);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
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
            <span className="op-eyebrow">Welcome back</span>
            <h1>Sign in to OpenPath</h1>
            <p className="op-auth-intro">
              Enter your account details to open your role-based dashboard.
            </p>

            {successMessage && !serverError && (
              <div className="op-alert op-alert-success" role="status">
                <i className="bi bi-check-circle-fill" aria-hidden="true"></i>
                <span>{successMessage}</span>
              </div>
            )}

            {serverError && (
              <div className="op-alert op-alert-danger" role="alert">
                <i className="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="op-field">
                <label htmlFor="login-email">Email address</label>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  className={`op-input ${errors.email ? 'op-input-invalid' : ''}`}
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={handleChange}
                  autoComplete="email"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'login-email-error' : undefined}
                />
                {errors.email && (
                  <p className="op-field-error" id="login-email-error">
                    <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
                    {errors.email}
                  </p>
                )}
              </div>

              <div className="op-field">
                <label htmlFor="login-password">Password</label>
                <div className="op-password-wrap">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    className={`op-input op-input-password ${errors.password ? 'op-input-invalid' : ''}`}
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={handleChange}
                    autoComplete="current-password"
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? 'login-password-error' : undefined}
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
                {errors.password && (
                  <p className="op-field-error" id="login-password-error">
                    <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
                    {errors.password}
                  </p>
                )}
              </div>

              <button type="submit" className="op-btn op-btn-primary op-btn-lg op-btn-block" disabled={submitting}>
                {submitting ? (
                  <>
                    <span className="op-spinner op-spinner-sm" aria-hidden="true"></span>
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in
                    <i className="bi bi-arrow-right" aria-hidden="true"></i>
                  </>
                )}
              </button>
            </form>

            <p className="op-auth-switch">
              New to OpenPath? <Link to="/register">Create an account</Link>
            </p>
          </div>

          <aside className="op-auth-aside">
            <div>
              <span className="op-auth-kicker">OpenPath</span>
              <h2>Welcome back to your path.</h2>
              <p>Sign in to reach the dashboard built for your role.</p>
            </div>

            <ul className="op-auth-points">
              <li>
                <i className="bi bi-shield-lock" aria-hidden="true"></i>
                <span>JWT authentication makes every request verifiable.</span>
              </li>
              <li>
                <i className="bi bi-people" aria-hidden="true"></i>
                <span>Separate dashboards for Learners, Contributors and Reviewers.</span>
              </li>
              <li>
                <i className="bi bi-database-check" aria-hidden="true"></i>
                <span>Accounts live in MySQL with BCrypt-hashed passwords.</span>
              </li>
            </ul>

            <p className="op-auth-aside-foot">Your Goals. Your Pace. Your Path.</p>
          </aside>
        </div>
      </div>
    </section>
  );
}
