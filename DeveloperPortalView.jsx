import React from 'react';
import { formatCount, formatSizeMB } from './helpers';
import { deleteSubmission } from './storeService';
import emptyStateImg from './empty-state.webp';

export default function DeveloperPortalView({
  user,
  apps = [],
  submissions = [],
  downloadsDaily = {},
  onOpenAuth,
  onNavigate,
  onOpenApp,
  onEditApp,
  onToast
}) {
  if (!user) {
    return (
      <div className="form-card empty-state-box" style={{ padding: 36 }}>
        <img src={emptyStateImg} alt="Developer Studio" className="empty-state-img" />
        <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8 }}>Developer Studio &amp; Analytics</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: 18 }}>
          Sign in to manage your published APKs, push new versions, and view daily download stats.
        </p>
        <button className="btn btn-primary" onClick={onOpenAuth}>
          <i className="fa-solid fa-right-to-bracket" /> Sign In as Developer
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
      <div className="section-head" style={{ marginTop: 0, flexWrap: 'wrap' }}>
        <div>
          <h1 className="section-title">Developer Studio</h1>
          <p style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
            Signed in as <strong>{user.displayName}</strong> ({user.email})
          </p>
        </div>
        <button className="btn btn-primary btn-nowrap" onClick={() => onNavigate('submit')}>
          <i className="fa-solid fa-cloud-arrow-up" /> Upload New APK
        </button>
      </div>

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
          <strong>
            <i className="fa-solid fa-star" style={{ color: '#f59e0b', marginRight: 4, fontSize: 14 }} />
            {avgRating}
          </strong>
          <span>Avg Rating</span>
        </div>
      </div>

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
                  gap: 10,
                  flexWrap: 'wrap',
                  padding: 13,
                  borderRadius: 14,
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)'
                }}
              >
                <div style={{ cursor: 'pointer', flex: 1, minWidth: 180 }} onClick={() => onOpenApp(app)}>
                  <strong style={{ fontSize: 14.5 }}>{app.name}</strong>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                    v{app.version} • {formatCount(app.downloads)} downloads •{' '}
                    <i className="fa-solid fa-star" style={{ color: '#f59e0b', fontSize: 11 }} /> {Number(app.ratingAvg || 0).toFixed(1)}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="vt-badge clean">LIVE</span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm btn-nowrap"
                    onClick={() => onEditApp?.(app)}
                  >
                    <i className="fa-solid fa-pen-to-square" /> Update App
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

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
                  <div style={{ fontWeight: 700, fontSize: 14.5, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    {sub.name}
                    {sub.isUpdate && <span className="count-pill" style={{ fontSize: 10.5 }}>UPDATE</span>}
                    <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>v{sub.version} • {formatSizeMB(sub.sizeMB)}</span>
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 3 }}>
                    Security: <strong>{sub.vtStatus}</strong> ({sub.vtStats?.malicious || 0} threats)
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
                    <i
                      className={`fa-solid ${
                        sub.status === 'approved'
                          ? 'fa-circle-check'
                          : sub.status === 'rejected'
                          ? 'fa-circle-xmark'
                          : 'fa-clock'
                      }`}
                    />
                    {sub.status.toUpperCase()}
                  </span>
                  {sub.status !== 'approved' && (
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDeleteSub(sub.id)}
                      aria-label="Delete submission"
                    >
                      <i className="fa-solid fa-trash" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
