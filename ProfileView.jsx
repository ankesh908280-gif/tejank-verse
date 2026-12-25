import React, { useEffect, useState } from 'react';
import { getSavedProfile, updateUserProfileData } from './storeService';
import AppCard from './AppCard';
import emptyStateImg from './empty-state.webp';

export const AVATAR_PRESETS = [
  { id: 'rocket', icon: 'fa-solid fa-rocket', bg: 'linear-gradient(135deg, #6366f1, #a855f7)' },
  { id: 'code', icon: 'fa-solid fa-code', bg: 'linear-gradient(135deg, #0ea5e9, #2563eb)' },
  { id: 'fire', icon: 'fa-solid fa-fire', bg: 'linear-gradient(135deg, #f97316, #ec4899)' },
  { id: 'crown', icon: 'fa-solid fa-crown', bg: 'linear-gradient(135deg, #f59e0b, #ef4444)' },
  { id: 'bolt', icon: 'fa-solid fa-bolt', bg: 'linear-gradient(135deg, #10b981, #06b6d4)' },
  { id: 'star', icon: 'fa-solid fa-wand-magic-sparkles', bg: 'linear-gradient(135deg, #8b5cf6, #ec4899)' },
  { id: 'game', icon: 'fa-solid fa-gamepad', bg: 'linear-gradient(135deg, #ec4899, #6366f1)' },
  { id: 'shield', icon: 'fa-solid fa-shield-halved', bg: 'linear-gradient(135deg, #14b8a6, #3b82f6)' }
];

export function UserAvatar({ profile, size = 64 }) {
  const preset = AVATAR_PRESETS.find((p) => p.id === profile?.avatarPreset) || AVATAR_PRESETS[0];
  if (profile?.photoURL) {
    return (
      <img
        src={profile.photoURL}
        alt={profile.displayName || 'User'}
        className="profile-avatar-img"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <div
      className="profile-avatar-badge"
      style={{ width: size, height: size, background: preset.bg, fontSize: Math.round(size * 0.42), color: '#fff' }}
    >
      <i className={preset.icon} />
    </div>
  );
}

export default function ProfileView({
  user,
  isAdmin,
  apps = [],
  savedAppIds = [],
  profiles = {},
  creatorUid = '',
  creatorFallbackName = '',
  onOpenAuth,
  onNavigate,
  onOpenApp,
  onLogout,
  onProfileUpdated,
  onToast
}) {
  const isPublicCreatorView = Boolean(creatorUid && creatorUid !== user?.uid);
  const targetUid = isPublicCreatorView ? creatorUid : user?.uid || '';

  const remoteProfile = (targetUid && profiles?.[targetUid]) || {};
  const merged = isPublicCreatorView
    ? {
        displayName: remoteProfile.displayName || creatorFallbackName || 'Indie Developer',
        bio: remoteProfile.bio || 'Android app creator on Tejank Verse.',
        avatarPreset: remoteProfile.avatarPreset || 'code',
        photoURL: remoteProfile.photoURL || '',
        instagram: remoteProfile.instagram || '',
        github: remoteProfile.github || '',
        website: remoteProfile.website || ''
      }
    : { ...getSavedProfile(user?.uid, user), ...remoteProfile };

  const [displayName, setDisplayName] = useState(merged.displayName || '');
  const [bio, setBio] = useState(merged.bio || '');
  const [avatarPreset, setAvatarPreset] = useState(merged.avatarPreset || 'rocket');
  const [photoURL, setPhotoURL] = useState(merged.photoURL || '');
  const [instagram, setInstagram] = useState(merged.instagram || '');
  const [github, setGithub] = useState(merged.github || '');
  const [website, setWebsite] = useState(merged.website || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isPublicCreatorView && user) {
      const p = { ...getSavedProfile(user.uid, user), ...(profiles?.[user.uid] || {}) };
      setDisplayName(p.displayName || user.displayName || '');
      setBio(p.bio || '');
      setAvatarPreset(p.avatarPreset || 'rocket');
      setPhotoURL(p.photoURL || '');
      setInstagram(p.instagram || '');
      setGithub(p.github || '');
      setWebsite(p.website || '');
    }
  }, [user?.uid, isPublicCreatorView]);

  const creatorApps = apps.filter(
    (a) =>
      (targetUid && a.developerUid === targetUid) ||
      (isPublicCreatorView && creatorFallbackName && a.developerName === creatorFallbackName)
  );
  const savedApps = apps.filter((a) => savedAppIds.includes(a.id));

  if (isPublicCreatorView) {
    return (
      <div>
        <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('home')} style={{ marginBottom: 14 }}>
          <i className="fa-solid fa-arrow-left" /> Back to Store
        </button>

        <div className="details-card profile-hero-card">
          <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
            <UserAvatar profile={merged} size={78} />
            <div style={{ flex: 1, minWidth: 200 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h1 style={{ fontSize: 24, fontWeight: 800 }}>{merged.displayName}</h1>
                <span className="count-pill">
                  <i className="fa-solid fa-circle-check" style={{ marginRight: 5 }} />Verified Creator
                </span>
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 6 }}>{merged.bio}</p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                {merged.instagram && (
                  <a
                    href={merged.instagram.startsWith('http') ? merged.instagram : `https://instagram.com/${merged.instagram.replace(/^@/, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    <i className="fa-brands fa-instagram" /> Instagram
                  </a>
                )}
                {merged.github && (
                  <a
                    href={merged.github.startsWith('http') ? merged.github : `https://github.com/${merged.github.replace(/^@/, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    <i className="fa-brands fa-github" /> GitHub
                  </a>
                )}
                {merged.website && (
                  <a
                    href={merged.website.startsWith('http') ? merged.website : `https://${merged.website}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    <i className="fa-solid fa-globe" /> Website
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="section-head">
          <h2 className="section-title">
            Published Apps <span className="count-pill">{creatorApps.length}</span>
          </h2>
        </div>
        {creatorApps.length === 0 ? (
          <div className="details-card empty-state-box">
            <img src={emptyStateImg} alt="No apps" className="empty-state-img" />
            <p>No published apps yet from this creator.</p>
          </div>
        ) : (
          <div className="app-tile-grid">
            {creatorApps.map((app) => (
              <AppCard key={app.id} app={app} onOpen={onOpenApp} />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="details-card empty-state-box" style={{ padding: 36 }}>
        <img src={emptyStateImg} alt="Sign in" className="empty-state-img" />
        <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8 }}>Customize Your Tejank Verse Profile</h1>
        <p style={{ color: 'var(--text-muted)', maxWidth: 440, margin: '0 auto 18px', fontSize: 14 }}>
          Sign in to choose your avatar, set your developer bio &amp; social links, upload APKs, and track live downloads.
        </p>
        <button className="btn btn-primary" onClick={onOpenAuth}>
          <i className="fa-solid fa-right-to-bracket" /> Login / Sign Up
        </button>
      </div>
    );
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updateUserProfileData(user, {
        displayName,
        bio,
        avatarPreset,
        photoURL,
        instagram,
        github,
        website
      });
      onProfileUpdated?.(updated);
      onToast?.('Profile customized & saved!');
    } catch (err) {
      onToast?.(err.message || 'Could not save profile');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="details-card profile-hero-card">
        <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
          <UserAvatar profile={{ displayName, avatarPreset, photoURL }} size={78} />
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: 23, fontWeight: 800 }}>{displayName || user.displayName}</h1>
              <span className="count-pill">{isAdmin ? 'Admin & Founder' : 'Developer / Member'}</span>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: 13.5, marginTop: 4 }}>{user.email}</p>
            {bio && <p style={{ fontSize: 14, marginTop: 6 }}>{bio}</p>}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
              <button className="btn btn-primary btn-sm" onClick={() => onNavigate('dev')}>
                <i className="fa-solid fa-chart-column" /> Open Dev Studio
              </button>
              {isAdmin && (
                <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('admin')}>
                  <i className="fa-solid fa-shield-halved" /> Admin Panel
                </button>
              )}
              <button className="btn btn-danger btn-sm" onClick={onLogout}>
                <i className="fa-solid fa-right-from-bracket" /> Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>

      {savedApps.length > 0 && (
        <div style={{ marginBottom: 18 }}>
          <div className="section-head" style={{ marginTop: 6 }}>
            <h2 className="section-title">
              <i className="fa-solid fa-bookmark" style={{ color: 'var(--accent)' }} /> Saved Apps
              <span className="count-pill">{savedApps.length}</span>
            </h2>
          </div>
          <div className="app-tile-grid">
            {savedApps.map((app) => (
              <AppCard key={app.id} app={app} onOpen={onOpenApp} />
            ))}
          </div>
        </div>
      )}

      <form className="form-card" onSubmit={handleSave}>
        <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <i className="fa-solid fa-sliders" style={{ color: 'var(--accent)' }} /> Customize Profile
        </h2>

        <div className="field">
          <label>Choose Avatar Badge</label>
          <div className="avatar-picker-row">
            {AVATAR_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`avatar-preset-btn ${avatarPreset === p.id && !photoURL ? 'active' : ''}`}
                style={{ background: p.bg, color: '#fff' }}
                onClick={() => {
                  setAvatarPreset(p.id);
                  setPhotoURL('');
                }}
                aria-label={`Select ${p.id} avatar`}
              >
                <i className={p.icon} />
                {avatarPreset === p.id && !photoURL && (
                  <i className="fa-solid fa-circle-check avatar-check" />
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="form-grid">
          <div className="field">
            <label>Display Name *</label>
            <input
              className="input"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name or studio name"
            />
          </div>
          <div className="field">
            <label>Custom Avatar Image URL (Optional)</label>
            <input
              className="input"
              value={photoURL}
              onChange={(e) => setPhotoURL(e.target.value)}
              placeholder="https://... (leave blank to use badge)"
            />
          </div>
        </div>

        <div className="field">
          <label>Bio / Tagline</label>
          <textarea
            className="textarea"
            rows={2}
            maxLength={180}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="e.g. Indie Android Developer • Building helpful apps for students"
          />
        </div>

        <div className="form-grid">
          <div className="field">
            <label><i className="fa-brands fa-instagram" style={{ marginRight: 6 }} />Instagram Handle / URL</label>
            <input
              className="input"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              placeholder="@yourhandle"
            />
          </div>
          <div className="field">
            <label><i className="fa-brands fa-github" style={{ marginRight: 6 }} />GitHub Username / URL</label>
            <input
              className="input"
              value={github}
              onChange={(e) => setGithub(e.target.value)}
              placeholder="your-github"
            />
          </div>
        </div>

        <div className="field">
          <label><i className="fa-solid fa-globe" style={{ marginRight: 6 }} />Website / Portfolio URL</label>
          <input
            className="input"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            placeholder="https://yourportfolio.com"
          />
        </div>

        <div style={{ marginTop: 14 }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <i className="fa-solid fa-floppy-disk" />
            {saving ? 'Saving Profile...' : 'Save Profile Changes'}
          </button>
        </div>
      </form>

      {creatorApps.length > 0 && (
        <>
          <div className="section-head">
            <h2 className="section-title">
              Your Published Apps <span className="count-pill">{creatorApps.length}</span>
            </h2>
          </div>
          <div className="app-tile-grid">
            {creatorApps.map((app) => (
              <AppCard key={app.id} app={app} onOpen={onOpenApp} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
