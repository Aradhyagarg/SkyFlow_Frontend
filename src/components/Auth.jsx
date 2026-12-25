import React, { useState } from 'react';
import { User, Lock, AlertTriangle, CheckCircle, LogIn, UserPlus, Mail, Eye, EyeOff, Loader2 } from 'lucide-react';

function Auth({
  authMode,
  setAuthMode,
  authEmail,
  setAuthEmail,
  authPassword,
  setAuthPassword,
  authError,
  setAuthError,
  authSuccess,
  setAuthSuccess,
  authLoading,
  handleAuth,
  onContinueAsGuest,
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const switchMode = (nextMode) => {
    setAuthMode(nextMode);
    setAuthError('');
    setAuthSuccess('');
    setFieldErrors({});
    if (nextMode !== 'login') setAuthPassword('');
    setShowPassword(false);
  };

  const onSubmit = (e) => {
    e.preventDefault();
    const errs = {};
    const emailTrimmed = authEmail.trim();
    if (!emailTrimmed) {
      errs.email = 'Please enter your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
      errs.email = 'Please enter a valid email address.';
    }
    if (authMode !== 'forgot') {
      if (!authPassword) {
        errs.password = 'Please enter your password.';
      } else if (authMode === 'register' && authPassword.length < 6) {
        errs.password = 'Password must be at least 6 characters.';
      }
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;
    handleAuth(e);
  };

  const heading =
    authMode === 'forgot'
      ? 'Forgot Password'
      : authMode === 'register'
      ? 'Create Account'
      : 'Welcome Back';

  const subtitle =
    authMode === 'forgot'
      ? 'Enter your registered email and we will send you a password reset link.'
      : authMode === 'register'
      ? 'Join SkyFlow Aero to book flights, pick seats, and manage your trips.'
      : 'Sign in to view your trips, saved profile, and book flights faster.';

  return (
    <div className="animate-fade-in auth-wrapper">
      <div className="glass-panel auth-card">
        <div style={{ textAlign: 'center', marginBottom: '26px' }}>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800 }}>{heading}</h2>
          <p className="auth-subtitle">{subtitle}</p>
        </div>

        {/* Tab toggles (hidden in forgot mode) */}
        {authMode !== 'forgot' && (
          <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'login'}
              onClick={() => switchMode('login')}
              className={`auth-tab ${authMode === 'login' ? 'active' : ''}`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'register'}
              onClick={() => switchMode('register')}
              className={`auth-tab ${authMode === 'register' ? 'active' : ''}`}
            >
              Register
            </button>
          </div>
        )}

        <form onSubmit={onSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="auth-email" className="form-label">Email Address</label>
            <div style={{ position: 'relative' }}>
              <User
                size={18}
                aria-hidden="true"
                style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }}
              />
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                className={`form-input ${fieldErrors.email ? 'input-error' : ''}`}
                placeholder="name@example.com"
                value={authEmail}
                onChange={(e) => {
                  setAuthEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
                }}
                aria-invalid={!!fieldErrors.email}
                aria-describedby={fieldErrors.email ? 'auth-email-error' : undefined}
                style={{ paddingLeft: '44px' }}
              />
            </div>
            {fieldErrors.email && (
              <span id="auth-email-error" className="field-error" role="alert">
                {fieldErrors.email}
              </span>
            )}
          </div>

          {authMode !== 'forgot' && (
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="auth-password" className="form-label">Password</label>
              <div style={{ position: 'relative' }}>
                <Lock
                  size={18}
                  aria-hidden="true"
                  style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }}
                />
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                  className={`form-input ${fieldErrors.password ? 'input-error' : ''}`}
                  placeholder={authMode === 'register' ? 'At least 6 characters' : 'Enter your password'}
                  value={authPassword}
                  onChange={(e) => {
                    setAuthPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
                  }}
                  aria-invalid={!!fieldErrors.password}
                  aria-describedby={fieldErrors.password ? 'auth-password-error' : undefined}
                  style={{ paddingLeft: '44px', paddingRight: '46px' }}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {fieldErrors.password && (
                <span id="auth-password-error" className="field-error" role="alert">
                  {fieldErrors.password}
                </span>
              )}
              {authMode === 'register' && !fieldErrors.password && (
                <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  Use at least 6 characters. A verification link will be sent to your email.
                </span>
              )}
            </div>
          )}

          {authMode === 'login' && (
            <div style={{ textAlign: 'right', marginTop: '-8px' }}>
              <button
                type="button"
                className="auth-text-btn"
                onClick={() => switchMode('forgot')}
              >
                Forgot Password?
              </button>
            </div>
          )}

          {authError && (
            <div className="alert-banner error" role="alert">
              <AlertTriangle size={16} style={{ flexShrink: 0 }} aria-hidden="true" />
              <span>{authError}</span>
            </div>
          )}

          {authSuccess && (
            <div className="alert-banner success" role="status">
              <CheckCircle size={16} style={{ flexShrink: 0 }} aria-hidden="true" />
              <span>{authSuccess}</span>
            </div>
          )}

          <button
            type="submit"
            className="btn-primary"
            disabled={authLoading}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              marginTop: '4px',
              height: '48px',
            }}
          >
            {authLoading ? (
              <>
                <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                {authMode === 'login' && 'Signing in...'}
                {authMode === 'register' && 'Creating account...'}
                {authMode === 'forgot' && 'Sending link...'}
              </>
            ) : (
              <>
                {authMode === 'login' && <LogIn size={18} aria-hidden="true" />}
                {authMode === 'register' && <UserPlus size={18} aria-hidden="true" />}
                {authMode === 'forgot' && <Mail size={18} aria-hidden="true" />}
                {authMode === 'login' && 'Sign In'}
                {authMode === 'register' && 'Create Account'}
                {authMode === 'forgot' && 'Send Reset Link'}
              </>
            )}
          </button>

          {authMode === 'forgot' && (
            <div style={{ textAlign: 'center', marginTop: '4px' }}>
              <button
                type="button"
                className="auth-text-btn muted"
                onClick={() => switchMode('login')}
              >
                ← Back to Sign In
              </button>
            </div>
          )}

          {onContinueAsGuest && authMode !== 'forgot' && (
            <div style={{ textAlign: 'center', borderTop: '1px solid var(--glass-border)', paddingTop: '14px', marginTop: '4px' }}>
              <button
                type="button"
                className="auth-text-btn muted"
                onClick={onContinueAsGuest}
              >
                Browse & search flights as a guest →
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

export default Auth;
