import React from 'react';
import { BarChart3, Clock, CheckCircle2, XCircle, Trash2, UploadCloud } from 'lucide-react';
import { formatCount, formatSizeMB } from '../utils/helpers';
import { deleteSubmission } from '../services/storeService';

export default function DeveloperPortalView({
  user,
  apps = [],
  submissions = [],
  downloadsDaily = {},
  onOpenAuth,
  onNavigate,
  onOpenApp,
  onToast
}) {
  if (!user) {
    return (
      <div className="form-card" style={{ textAlign: 'center', padding: 40 }}>
        <BarChart3 size={42} color="var(--accent)" style={{ marginBottom: 12 }} />
        <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8 }}>Developer Studio & Analytics</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: 18 }}>
          Sign in to manage your published APKs, check approval status, and view daily download stats.
        </p>
        <button className="btn btn-primary" onClick={onOpenAuth}>
          Sign In as Developer
        </button>
      </div>
    );
  }

  const myLiveApps = apps.filter((a) => a.developerUid === user.uid);
  const mySubmissions = submissions.filter((s) => s.developerUid === user.uid);
  const totalDownloads = myLiveApps.reduce((sum, a) => sum + (Number(a.downloads) || 0), 0);
  const avgRating = myLiveApps.length
    ? (myLiveApps.reduce((s, a) => s + (Number(a.ratingAvg) || 0), 0) / myLiveApps.length).toFixed(1)
    : '0.0';

  // Aggregate daily downloads across developer's apps
  const dailyTotals = {};
  myLiveApps.forEach((a) => {
    const map = downloadsDaily[a.id] || {};
    Object.entries(map).forEach(([date, count]) => {
      dailyTotals[date] = (dailyTotals[date] || 0) + (Number(count) || 0);
    });
  });
  const chartEntries = Object.entries(dailyTotals)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-7);
  const maxDaily = Math.max(...chartEntries.map(([, v]) => v), 1);

  async function handleDeleteSub(id) {
    await deleteSubmission(id);
    onToast?.('Submission removed.');
  }

  return (
    <div>
      <div className="section-head" style={{ marginTop: 0 }}>
        <div>
          <h1 className="section-title">Developer Studio</h1>
          <p style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
            Signed in as <strong>{user.displayName}</strong> ({user.email})
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => onNavigate('submit')}>
          <UploadCloud size={16} /> Upload New APK
        </button>
      </div>

      {/* KPI Cards */}
      <div className="details-stats" style={{ marginTop: 14 }}>
        <div className="stat-tile">
          <strong>{myLiveApps.length}</strong>
          <span>Published Apps</span>
        </div>
        <div className="stat-tile">
          <strong>{mySubmissions.filter((s) => s.status === 'pending').length}</strong>
          <span>Pending Review</span>
        </div>
        <div className="stat-tile">
          <strong>{formatCount(totalDownloads)}</strong>
          <span>Total Downloads</span>
        </div>
        <div className="stat-tile">
          <strong>★ {avgRating}</strong>
          <span>Avg Rating</span>
        </div>
      </div>

      {/* Analytics Bar Chart */}
      <div className="details-card">
        <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 6 }}>
          Daily Downloads (Last 7 Active Days)
        </h3>
        {chartEntries.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: 13.5 }}>
            No download data recorded yet. Publish an app to start tracking daily downloads!
          </p>
        ) : (
          <div className="chart-bars">
            {chartEntries.map(([date, val]) => (
              <div key={date} className="chart-col">
                <span style={{ fontSize: 11.5, fontWeight: 700 }}>{val}</span>
                <div
                  className="chart-bar"
                  style={{ height: `${Math.max(12, Math.round((val / maxDaily) * 115))}px` }}
                />
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{date.slice(5)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Submissions Queue */}
      <div className="details-card">
        <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>
          My Submissions ({mySubmissions.length})
        </h3>
        {mySubmissions.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: 13.5 }}>No submissions yet.</p>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {mySubmissions.map((sub) => (
              <div
                key={sub.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                  padding: 14,
                  borderRadius: 14,
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)'
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14.5 }}>
                    {sub.name} <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>v{sub.version} • {formatSizeMB(sub.sizeMB)}</span>
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 3 }}>
                    VirusTotal: <strong>{sub.vtStatus}</strong> ({sub.vtStats?.malicious || 0} threats)
                    {sub.adminNote ? ` • Note: ${sub.adminNote}` : ''}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    className={`vt-badge ${
                      sub.status === 'approved'
                        ? 'clean'
                        : sub.status === 'rejected'
                        ? 'flagged'
                        : 'scanning'
                    }`}
                  >
                    {sub.status === 'approved' && <CheckCircle2 size={12} />}
                    {sub.status === 'rejected' && <XCircle size={12} />}
                    {sub.status === 'pending' && <Clock size={12} />}
                    {sub.status.toUpperCase()}
                  </span>
                  {sub.status !== 'approved' && (
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDeleteSub(sub.id)}
                      aria-label="Delete submission"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Live Published Apps */}
      <div className="details-card">
        <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>
          My Live Apps ({myLiveApps.length})
        </h3>
        {myLiveApps.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: 13.5 }}>No live apps published yet.</p>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {myLiveApps.map((app) => (
              <div
                key={app.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 12,
                  borderRadius: 14,
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)',
                  cursor: 'pointer'
                }}
                onClick={() => onOpenApp(app)}
              >
                <div>
                  <strong style={{ fontSize: 14.5 }}>{app.name}</strong>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    v{app.version} • {formatCount(app.downloads)} downloads • ★ {app.ratingAvg || 0}
                  </div>
                </div>
                <span className="vt-badge clean">LIVE</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
