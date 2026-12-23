import React, { useState } from 'react';
import { X, Mail, Lock, User, LogIn } from 'lucide-react';
import {
  isDemoMode,
  loginWithGoogle,
  loginWithEmail,
  registerWithEmail,
  switchDemoRole
} from '../services/storeService';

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
          className="btn btn-secondary"
          style={{ width: '100%', marginBottom: 14 }}
          onClick={handleGoogle}
          disabled={busy}
        >
          <LogIn size={16} />
          Continue with Google
        </button>

        <form onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <div className="field">
              <label>Developer / Display Name</label>
              <div style={{ position: 'relative' }}>
                <input
                  className="input"
                  required
                  placeholder="e.g. Ankesh Kushwaha"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="field">
            <label>Email Address</label>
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
            <label>Password</label>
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
              {err}
            </p>
          )}

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={busy}>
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
