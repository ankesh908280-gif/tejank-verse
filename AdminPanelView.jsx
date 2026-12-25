import React, { useState } from 'react';
import {
  approveSubmission,
  rejectSubmission,
  refreshVirusTotalReport,
  toggleAppFlag,
  deleteLiveApp,
  saveSiteSettings
} from './storeService';
import { formatCount, formatSizeMB } from './helpers';
import emptyStateImg from './empty-state.webp';

export default function AdminPanelView({
  isAdmin,
  apps = [],
  submissions = [],
  settings = {},
  onToast
}) {
  const [rejectReasons, setRejectReasons] = useState({});
  const [broadcast, setBroadcast] = useState(settings.broadcast || '');
  const [tagline, setTagline] = useState(settings.siteTagline || '');
  const [busyId, setBusyId] = useState('');

  if (!isAdmin) {
    return (
      <div className="form-card empty-state-box" style={{ padding: 40 }}>
        <i className="fa-solid fa-shield-halved" style={{ fontSize: 42, color: 'var(--danger)', marginBottom: 12 }} />
        <h2 style={{ fontSize: 22, fontWeight: 800 }}>Admin Access Restricted</h2>
        <p style={{ color: 'var(--text-muted)', marginTop: 6 }}>
          Only verified Tejank Verse administrators can review APK submissions and manage the store.
        </p>
      </div>
    );
  }

  const pendingSubs = submissions.filter((s) => s.status === 'pending');

  async function handleApprove(sub) {
    setBusyId(sub.id);
    try {
      await approveSubmission(sub);
      onToast?.(
        sub.isUpdate
          ? `${sub.name} updated live! Old downloads & ratings preserved.`
          : `${sub.name} approved and published live!`
      );
    } catch (err) {
      onToast?.(err.message || 'Approval failed');
    } finally {
      setBusyId('');
    }
  }

  async function handleReject(sub) {
    setBusyId(sub.id);
    try {
      await rejectSubmission(sub.id, rejectReasons[sub.id] || 'Failed safety/quality review.');
      onToast?.(`${sub.name} rejected.`);
    } catch (err) {
      onToast?.(err.message || 'Rejection failed');
    } finally {
      setBusyId('');
    }
  }

  async function handleRefreshVt(sub) {
    setBusyId(sub.id);
    try {
      await refreshVirusTotalReport(sub);
      onToast?.(`Security report refreshed for ${sub.name}`);
    } catch (err) {
      onToast?.(err.message || 'Refresh failed');
    } finally {
      setBusyId('');
    }
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    await saveSiteSettings({ broadcast: broadcast.trim(), siteTagline: tagline.trim() });
    onToast?.('Store broadcast & settings updated!');
  }

  return (
    <div>
      <div className="section-head" style={{ marginTop: 0, flexWrap: 'wrap' }}>
        <div>
          <h1 className="section-title">Admin Control Center</h1>
          <p style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
            Inspect security scans, approve/reject developer APKs &amp; updates, and manage Tejank Verse
          </p>
        </div>
        <span className="count-pill btn-nowrap">{pendingSubs.length} Pending</span>
      </div>

      <div className="details-card">
        <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 14 }}>
          Pending APK Approval Queue ({pendingSubs.length})
        </h3>
        {pendingSubs.length === 0 ? (
          <div className="empty-state-box">
            <img src={emptyStateImg} alt="All caught up" className="empty-state-img" />
            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
              All caught up! No pending APK submissions waiting for review.
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 14 }}>
            {pendingSubs.map((sub) => {
              const vt = sub.vtStats || { malicious: 0, suspicious: 0, harmless: 0, total: 0 };
              const isClean = sub.vtStatus === 'clean' && (vt.malicious || 0) === 0;
              return (
                <div
                  key={sub.id}
                  style={{
                    padding: 16,
                    borderRadius: 16,
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: 16 }}>{sub.name}</strong>
                        {sub.isUpdate && (
                          <span className="count-pill" style={{ fontSize: 11 }}>
                            <i className="fa-solid fa-arrows-rotate" style={{ marginRight: 4 }} />UPDATE
                          </span>
                        )}
                      </div>
                      <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                        v{sub.version} • {formatSizeMB(sub.sizeMB)} • {sub.category}
                      </span>
                      <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                        Dev: <strong>{sub.developerName}</strong> • Pkg: <code>{sub.packageName}</code>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4, wordBreak: 'break-all' }}>
                        SHA-256: <code>{sub.sha256}</code>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                      <span className={`vt-badge ${isClean ? 'clean' : sub.vtStatus === 'scanning' ? 'scanning' : 'flagged'}`}>
                        <i className={`fa-solid ${isClean ? 'fa-shield-halved' : 'fa-triangle-exclamation'}`} />
                        VT: {vt.malicious || 0}/{vt.total || 72} Malicious ({sub.vtStatus})
                      </span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleRefreshVt(sub)}
                          disabled={busyId === sub.id}
                        >
                          <i className="fa-solid fa-rotate" /> Refresh Scan
                        </button>
                        {sub.vtReportUrl && (
                          <a
                            href={sub.vtReportUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-secondary btn-sm"
                          >
                            <i className="fa-solid fa-arrow-up-right-from-square" /> Full VT
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '10px 0' }}>
                    {sub.description}
                  </p>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                    <button
                      className="btn btn-success btn-sm"
                      disabled={busyId === sub.id}
                      onClick={() => handleApprove(sub)}
                    >
                      <i className="fa-solid fa-check" /> {sub.isUpdate ? 'Approve Update' : 'Approve & Publish'}
                    </button>
                    <input
                      className="input"
                      style={{ maxWidth: 260, padding: '6px 10px', fontSize: 12.5 }}
                      placeholder="Rejection reason (optional)"
                      value={rejectReasons[sub.id] || ''}
                      onChange={(e) =>
                        setRejectReasons((prev) => ({ ...prev, [sub.id]: e.target.value }))
                      }
                    />
                    <button
                      className="btn btn-danger btn-sm"
                      disabled={busyId === sub.id}
                      onClick={() => handleReject(sub)}
                    >
                      <i className="fa-solid fa-xmark" /> Reject
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="details-card">
        <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 12 }}>
          Manage Live Apps ({apps.length})
        </h3>
        <div style={{ display: 'grid', gap: 10 }}>
          {apps.map((app) => (
            <div
              key={app.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                flexWrap: 'wrap',
                padding: 12,
                borderRadius: 14,
                background: 'var(--bg-input)',
                border: '1px solid var(--border)'
              }}
            >
              <div>
                <strong style={{ fontSize: 14.5 }}>{app.name}</strong>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  v{app.version} • {formatCount(app.downloads)} downloads • {app.developerName}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  className={`btn btn-sm ${app.featured ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => {
                    toggleAppFlag(app.id, 'featured', !app.featured);
                    onToast?.(`${app.name} ${!app.featured ? 'featured' : 'unfeatured'}`);
                  }}
                >
                  <i className="fa-solid fa-star" /> Featured
                </button>
                <button
                  className={`btn btn-sm ${app.trending ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => {
                    toggleAppFlag(app.id, 'trending', !app.trending);
                    onToast?.(`${app.name} trending toggled`);
                  }}
                >
                  <i className="fa-solid fa-fire" /> Trending
                </button>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => {
                    deleteLiveApp(app.id);
                    onToast?.(`${app.name} removed from store.`);
                  }}
                  aria-label={`Delete ${app.name}`}
                >
                  <i className="fa-solid fa-trash" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <form className="details-card" onSubmit={handleSaveSettings}>
        <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
          <i className="fa-solid fa-bullhorn" style={{ color: 'var(--accent)' }} /> Broadcast Banner &amp; Site Settings
        </h3>
        <div className="field">
          <label>Announcement Banner (Leave empty to hide)</label>
          <input
            className="input"
            value={broadcast}
            onChange={(e) => setBroadcast(e.target.value)}
            placeholder="e.g. New apps added daily! All APKs are verified safe."
          />
        </div>
        <div className="field">
          <label>Hero Tagline</label>
          <input
            className="input"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="Fast, Virus-Scanned & Free Android APKs"
          />
        </div>
        <button type="submit" className="btn btn-primary btn-sm">
          <i className="fa-solid fa-floppy-disk" /> Save Store Settings
        </button>
      </form>
    </div>
  );
}
