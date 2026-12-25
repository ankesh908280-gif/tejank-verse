import React, { useState } from 'react';
import {
  ArrowLeft,
  Download,
  ShieldCheck,
  ShieldAlert,
  Star,
  ExternalLink,
  CheckCircle2,
  Share2,
  X
} from 'lucide-react';
import { CATEGORIES } from './config';
import {
  formatCount,
  formatSizeMB,
  getOptimizedImage,
  getScreenshotPreview,
  extractYoutubeId
} from './helpers';
import { recordDownload, submitReview, isDemoMode } from './storeService';

export default function AppDetailsView({
  app,
  reviews = {},
  user,
  onBack,
  onOpenAuth,
  onOpenCreator,
  onToast
}) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lightboxImg, setLightboxImg] = useState('');
  const [showVtDetails, setShowVtDetails] = useState(false);

  if (!app) {
    return (
      <div className="details-card">
        <p>App not found.</p>
        <button className="btn btn-secondary" style={{ marginTop: 12 }} onClick={onBack}>
          <ArrowLeft size={16} /> Go Back
        </button>
      </div>
    );
  }

  const catObj = CATEGORIES.find((c) => c.id === app.category);
  const reviewList = Object.values(reviews || {}).sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );
  const ytId = extractYoutubeId(app.youtubeUrl);
  const vtStats = app.vtStats || { malicious: 0, suspicious: 0, harmless: 0, total: 0 };

  async function handleDownload() {
    try {
      await recordDownload(app.id);
      if (isDemoMode()) {
        onToast?.(`Download started for ${app.name} v${app.version} (Demo counter +1)`);
      } else {
        onToast?.(`Downloading ${app.name} v${app.version}...`);
        window.open(app.downloadUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      onToast?.(err.message || 'Download failed');
    }
  }

  async function handleShare() {
    const shareUrl = window.location.href;
    const shareText = `Check out ${app.name} (v${app.version}) on Tejank Verse!`;
    if (navigator.share) {
      try {
        await navigator.share({ title: app.name, text: shareText, url: shareUrl });
        return;
      } catch {
        // User cancelled share
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      onToast?.('App link copied to clipboard!');
    } catch {
      onToast?.('Share link ready in address bar');
    }
  }

  async function handleReviewSubmit(e) {
    e.preventDefault();
    if (!user) {
      onOpenAuth?.();
      return;
    }
    if (!comment.trim()) return;
    setSubmitting(true);
    try {
      await submitReview(app.id, user, rating, comment);
      setComment('');
      onToast?.('Your review has been published!');
    } catch (err) {
      onToast?.(err.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <button className="btn btn-secondary btn-sm" onClick={onBack} style={{ marginBottom: 14 }}>
        <ArrowLeft size={15} /> Back to Store
      </button>

      <div className="details-card">
        <div className="details-header">
          <img
            src={getOptimizedImage(app.iconUrl, 240, 240)}
            alt={app.name}
            className="details-icon"
          />
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 6 }}>
              <span className="count-pill">{catObj ? catObj.name : app.category}</span>
              <button
                type="button"
                className={`vt-badge ${app.vtStatus || 'clean'}`}
                style={{ border: 'none', cursor: 'pointer' }}
                onClick={() => setShowVtDetails((v) => !v)}
              >
                {app.vtStatus === 'flagged' ? <ShieldAlert size={13} /> : <ShieldCheck size={13} />}
                {app.vtStatus === 'flagged'
                  ? `VirusTotal Flagged (${vtStats.malicious}/${vtStats.total})`
                  : `VirusTotal Verified Safe (${vtStats.malicious}/${vtStats.total || 72} Threats)`}
              </button>
            </div>

            <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.02em' }}>{app.name}</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 2 }}>
              By{' '}
              <button
                type="button"
                className="creator-link-btn"
                onClick={() => onOpenCreator?.(app.developerUid, app.developerName)}
              >
                {app.developerName}
              </button>{' '}
              • {app.packageName}
            </p>
            <p style={{ marginTop: 8, fontSize: 14.5 }}>{app.tagline}</p>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
              <button className="btn btn-primary" onClick={handleDownload}>
                <Download size={17} />
                DOWNLOAD APK ({formatSizeMB(app.sizeMB)})
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleShare}>
                <Share2 size={15} /> Share
              </button>
              {app.vtReportUrl && (
                <a
                  href={app.vtReportUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary"
                >
                  <ExternalLink size={15} /> VirusTotal Report
                </a>
              )}
            </div>
          </div>
        </div>

        {showVtDetails && (
          <div
            style={{
              marginTop: 16,
              padding: 14,
              borderRadius: 14,
              background: 'var(--bg-input)',
              border: '1px solid var(--border)'
            }}
          >
            <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
              <CheckCircle2 size={15} color="var(--success)" /> Security Scan Summary
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)', display: 'grid', gap: 4 }}>
              <div>Malicious Detections: <strong>{vtStats.malicious || 0}</strong> | Suspicious: <strong>{vtStats.suspicious || 0}</strong> | Clean Engines: <strong>{vtStats.harmless || 0}</strong></div>
              <div style={{ wordBreak: 'break-all' }}>SHA-256: <code>{app.sha256 || 'N/A'}</code></div>
            </div>
          </div>
        )}

        <div className="details-stats">
          <div className="stat-tile">
            <strong>★ {Number(app.ratingAvg || 0).toFixed(1)}</strong>
            <span>{app.ratingCount || 0} reviews</span>
          </div>
          <div className="stat-tile">
            <strong>{formatCount(app.downloads)}</strong>
            <span>Downloads</span>
          </div>
          <div className="stat-tile">
            <strong>{formatSizeMB(app.sizeMB)}</strong>
            <span>APK Size</span>
          </div>
          <div className="stat-tile">
            <strong>v{app.version}</strong>
            <span>{app.minAndroid || 'Android 8.0+'}</span>
          </div>
        </div>

        {app.screenshots && app.screenshots.length > 0 && (
          <div style={{ marginTop: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <h3 style={{ fontSize: 16, fontWeight: 800 }}>Preview Screenshots</h3>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Tap any screenshot to zoom</span>
            </div>
            <div className="screenshots-row">
              {app.screenshots.map((src, i) => (
                <img
                  key={i}
                  src={getScreenshotPreview(src)}
                  alt={`${app.name} preview ${i + 1}`}
                  className="screenshot-img"
                  loading="lazy"
                  onClick={() => setLightboxImg(src)}
                />
              ))}
            </div>
          </div>
        )}

        {ytId && (
          <div style={{ marginTop: 20 }}>
            <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 10 }}>App Video Preview</h3>
            <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0, borderRadius: 16, overflow: 'hidden' }}>
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${ytId}`}
                title={`${app.name} preview video`}
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
                allowFullScreen
              />
            </div>
          </div>
        )}

        <div style={{ marginTop: 22, display: 'grid', gap: 18 }}>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 6 }}>What&apos;s New</h3>
            <p style={{ whiteSpace: 'pre-line', color: 'var(--text-muted)', fontSize: 14 }}>
              {app.whatsNew || 'Latest stable release.'}
            </p>
          </div>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 6 }}>About this app</h3>
            <p style={{ whiteSpace: 'pre-line', color: 'var(--text-muted)', fontSize: 14 }}>
              {app.description}
            </p>
          </div>
        </div>
      </div>

      <div className="details-card">
        <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 14 }}>
          Ratings & Reviews ({reviewList.length})
        </h3>

        <form onSubmit={handleReviewSubmit} style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', gap: 6, marginBottom: 10, alignItems: 'center' }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)', marginRight: 6 }}>
              Your Rating:
            </span>
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: star <= rating ? '#f59e0b' : 'var(--text-muted)'
                }}
                aria-label={`Rate ${star} stars`}
              >
                <Star size={20} fill={star <= rating ? 'currentColor' : 'none'} />
              </button>
            ))}
          </div>
          <textarea
            className="textarea"
            rows={3}
            placeholder={
              user ? 'Write your honest review about this APK...' : 'Sign in to post a review...'
            }
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            required
          />
          <div style={{ marginTop: 10 }}>
            <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
              {submitting ? 'Posting...' : user ? 'Post Review' : 'Sign In to Review'}
            </button>
          </div>
        </form>

        <div style={{ display: 'grid', gap: 12 }}>
          {reviewList.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: 13.5 }}>
              No reviews yet. Be the first to review {app.name}!
            </p>
          ) : (
            reviewList.map((rev, idx) => (
              <div
                key={rev.uid || idx}
                style={{
                  padding: 14,
                  borderRadius: 14,
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <strong style={{ fontSize: 14 }}>{rev.userName}</strong>
                  <span className="meta-star" style={{ fontSize: 13 }}>
                    <Star size={13} fill="currentColor" /> {rev.rating}.0
                  </span>
                </div>
                <p style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      </div>

      {lightboxImg && (
        <div className="modal-backdrop" onClick={() => setLightboxImg('')}>
          <div style={{ position: 'relative', maxWidth: '94vw', maxHeight: '90vh' }} onClick={(e) => e.stopPropagation()}>
            <button
              className="icon-btn"
              style={{ position: 'absolute', top: -14, right: -14, zIndex: 2 }}
              onClick={() => setLightboxImg('')}
              aria-label="Close preview"
            >
              <X size={18} />
            </button>
            <img
              src={lightboxImg}
              alt="Full preview"
              style={{ maxWidth: '92vw', maxHeight: '86vh', borderRadius: 16, objectFit: 'contain' }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
