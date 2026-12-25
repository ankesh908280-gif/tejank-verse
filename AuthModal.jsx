import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  isDemoMode,
  loginWithGoogle,
  loginWithEmail,
  registerWithEmail,
  switchDemoRole
} from './storeService';

function GoogleLogoIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

export default function AuthModal({ onClose, onAuthSuccess, onToast }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const user =
        mode === 'login'
          ? await loginWithEmail(email, password)
          : await registerWithEmail(name, email, password);
      onAuthSuccess?.(user);
      onToast?.(`Welcome, ${user.displayName || user.email}!`);
      onClose();
    } catch (error) {
      setErr(error.message || 'Authentication failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setErr('');
    setBusy(true);
    try {
      const user = await loginWithGoogle();
      onAuthSuccess?.(user);
      onToast?.(`Signed in as ${user.displayName || user.email}`);
      onClose();
    } catch (error) {
      setErr(error.message || 'Google sign-in failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ fontSize: 20, fontWeight: 800 }}>
            {mode === 'login' ? 'Sign in to Tejank Verse' : 'Create Developer Account'}
          </h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <button
          type="button"
          className="btn btn-google"
          style={{ width: '100%', marginBottom: 14 }}
          onClick={handleGoogle}
          disabled={busy}
        >
          <GoogleLogoIcon />
          <span>Continue with Google</span>
        </button>

        <div className="auth-divider">
          <span>or with email</span>
        </div>

        <form onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <div className="field">
              <label><i className="fa-solid fa-user" style={{ marginRight: 6 }} />Developer / Display Name</label>
              <input
                className="input"
                required
                placeholder="e.g. Ankesh Kushwaha"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}

          <div className="field">
            <label><i className="fa-solid fa-envelope" style={{ marginRight: 6 }} />Email Address</label>
            <input
              type="email"
              className="input"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <label><i className="fa-solid fa-lock" style={{ marginRight: 6 }} />Password</label>
            <input
              type="password"
              className="input"
              required
              minLength={6}
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {err && (
            <p style={{ color: 'var(--danger)', fontSize: 13, marginBottom: 10, fontWeight: 600 }}>
              <i className="fa-solid fa-circle-exclamation" style={{ marginRight: 6 }} />
              {err}
            </p>
          )}

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={busy}>
            <i className={`fa-solid ${mode === 'login' ? 'fa-right-to-bracket' : 'fa-user-plus'}`} />
            {busy ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 14, fontSize: 13, color: 'var(--text-muted)' }}>
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button
            type="button"
            style={{ background: 'none', border: 'none', color: 'var(--accent)', fontWeight: 700, cursor: 'pointer' }}
            onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
          >
            {mode === 'login' ? 'Sign Up' : 'Sign In'}
          </button>
        </p>

        {isDemoMode() && (
          <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8, fontWeight: 700 }}>
              Quick Demo Role Switch:
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {['user', 'developer', 'admin'].map((r) => (
                <button
                  key={r}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ flex: 1, textTransform: 'capitalize' }}
                  onClick={() => {
                    const u = switchDemoRole(r);
                    onAuthSuccess?.(u);
                    onToast?.(`Switched to ${r.toUpperCase()} view`);
                    onClose();
                  }}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
