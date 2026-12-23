import React, { useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Check,
  X,
  RefreshCw,
  ExternalLink,
  Star,
  Flame,
  Trash2,
  Megaphone
} from 'lucide-react';
import {
  approveSubmission,
  rejectSubmission,
  refreshVirusTotalReport,
  toggleAppFlag,
  deleteLiveApp,
  saveSiteSettings
} from '../services/storeService';
import { formatCount, formatSizeMB } from '../utils/helpers';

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
      <div className="form-card" style={{ textAlign: 'center', padding: 40 }}>
        <ShieldAlert size={44} color="var(--danger)" style={{ marginBottom: 12 }} />
        <h2 style={{ fontSize: 22, fontWeight: 800 }}>Admin Access Restricted</h2>
        <p style={{ color: 'var(--text-muted)', marginTop: 6 }}>
          Only verified Tejank Verse administrators can review APK submissions and VirusTotal reports.
        </p>
      </div>
    );
  }

  const pendingSubs = submissions.filter((s) => s.status === 'pending');

  async function handleApprove(sub) {
    setBusyId(sub.id);
    try {
      await approveSubmission(sub);
      onToast?.(`${sub.name} approved and published live!`);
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
      onToast?.(`VirusTotal report refreshed for ${sub.name}`);
    } catch (err) {
      onToast?.(err.message || 'VirusTotal refresh failed');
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
      <div className="section-head" style={{ marginTop: 0 }}>
        <div>
          <h1 className="section-title">Admin Control Center</h1>
          <p style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
            Inspect VirusTotal scans, approve/reject developer APKs, and manage Tejank Verse
          </p>
        </div>
        <span className="count-pill">{pendingSubs.length} Pending</span>
      </div>

      {/* Pending Submissions Queue */}
      <div className="details-card">
        <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 14 }}>
          Pending APK Approval Queue ({pendingSubs.length})
        </h3>
        {pendingSubs.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
            All caught up! No pending APK submissions waiting for review.
          </p>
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
                      <strong style={{ fontSize: 16 }}>{sub.name}</strong>{' '}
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
                        {isClean ? <ShieldCheck size={13} /> : <ShieldAlert size={13} />}
                        VT: {vt.malicious || 0}/{vt.total || 72} Malicious ({sub.vtStatus})
                      </span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleRefreshVt(sub)}
                          disabled={busyId === sub.id}
                        >
                          <RefreshCw size={13} /> Refresh Scan
                        </button>
                        {sub.vtReportUrl && (
                          <a
                            href={sub.vtReportUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-secondary btn-sm"
                          >
                            <ExternalLink size={13} /> Full VT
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
                      <Check size={14} /> Approve & Publish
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
                      <X size={14} /> Reject
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Live Apps Management */}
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
                  <Star size={13} /> Featured
                </button>
                <button
                  className={`btn btn-sm ${app.trending ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => {
                    toggleAppFlag(app.id, 'trending', !app.trending);
                    onToast?.(`${app.name} trending toggled`);
                  }}
                >
                  <Flame size={13} /> Trending
                </button>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => {
                    deleteLiveApp(app.id);
                    onToast?.(`${app.name} removed from store.`);
                  }}
                  aria-label={`Delete ${app.name}`}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Broadcast & Site Settings */}
      <form className="details-card" onSubmit={handleSaveSettings}>
        <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Megaphone size={17} color="var(--accent)" /> Broadcast Banner & Site Settings
        </h3>
        <div className="field">
          <label>Announcement Banner (Leave empty to hide)</label>
          <input
            className="input"
            value={broadcast}
            onChange={(e) => setBroadcast(e.target.value)}
            placeholder="e.g. New apps added daily! All APKs are VirusTotal verified."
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
          Save Store Settings
        </button>
      </form>
    </div>
  );
}
