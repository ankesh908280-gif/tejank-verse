import React, { useState } from 'react';
import { CATEGORIES } from './config';
import {
  formatCount,
  formatSizeMB,
  getOptimizedImage,
  getScreenshotPreview,
  extractYoutubeId
} from './helpers';
import { recordDownload, submitReview, isDemoMode } from './storeService';
import AppCard from './AppCard';

export default function AppDetailsView({
  app,
  allApps = [],
  reviews = {},
  user,
  isSaved = false,
  onToggleSave,
  onBack,
  onOpenAuth,
  onOpenCreator,
  onOpenApp,
  onToast
}) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lightboxImg, setLightboxImg] = useState('');
  const [descExpanded, setDescExpanded] = useState(false);
  const [installHelpOpen, setInstallHelpOpen] = useState(false);

  if (!app) {
    return (
      <div className="details-card">
        <p>App not found.</p>
        <button className="btn btn-secondary" style={{ marginTop: 12 }} onClick={onBack}>
          <i className="fa-solid fa-arrow-left" /> Go Back
        </button>
      </div>
    );
  }

  const catObj = CATEGORIES.find((c) => c.id === app.category);
  const reviewList = Object.values(reviews || {}).sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );
  const ytId = extractYoutubeId(app.youtubeUrl);
  const relatedApps = allApps.filter((a) => a.id !== app.id).slice(0, 5);
  const isLongDesc = (app.description || '').length > 260;

  async function handleDownload() {
    try {
      await recordDownload(app.id);
      if (isDemoMode()) {
        onToast?.(`Download started for ${app.name} v${app.version} (Demo counter +1)`);
      } else {
        onToast?.(`Downloading ${app.name} v${app.version}...`);
        window.open(app.downloadUrl, '_blank', 'noopener,noreferrer');
      }
      setInstallHelpOpen(true);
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
        <i className="fa-solid fa-arrow-left" /> Back to Store
      </button>

      <div className="details-card">
        <div className="details-header">
          <img
            src={getOptimizedImage(app.iconUrl, 240, 240)}
            alt={app.name}
            className="details-icon"
            onError={(e) => {
              if (app.iconUrl && e.currentTarget.src !== app.iconUrl) {
                e.currentTarget.src = app.iconUrl;
              }
            }}
          />
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 6 }}>
              <span className="count-pill">{catObj ? catObj.name : app.category}</span>
              <span className="vt-badge clean">
                <i className="fa-solid fa-shield-halved" /> Verified Safe
              </span>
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
                <i className="fa-solid fa-download" />
                DOWNLOAD APK ({formatSizeMB(app.sizeMB)})
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleShare}>
                <i className="fa-solid fa-share-nodes" /> Share
              </button>
              <button
                type="button"
                className={`btn ${isSaved ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => onToggleSave?.(app.id)}
              >
                <i className={`${isSaved ? 'fa-solid' : 'fa-regular'} fa-bookmark`} />
                {isSaved ? 'Saved' : 'Save'}
              </button>
            </div>
            <button
              type="button"
              className="install-help-trigger"
              onClick={() => setInstallHelpOpen(true)}
            >
              <i className="fa-solid fa-circle-question" /> First time installing an APK? View 3-step guide
            </button>
          </div>
        </div>

        <div className="details-stats">
          <div className="stat-tile">
            <strong>
              <i className="fa-solid fa-star" style={{ color: '#f59e0b', marginRight: 4, fontSize: 14 }} />
              {Number(app.ratingAvg || 0).toFixed(1)}
            </strong>
            <span>
              {app.ratingCount || 0} {Number(app.ratingCount || 0) === 1 ? 'review' : 'reviews'}
            </span>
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
            <div className="screenshots-header">
              <h3 style={{ fontSize: 16, fontWeight: 800 }}>Preview Screenshots</h3>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                <i className="fa-solid fa-magnifying-glass-plus" style={{ marginRight: 5 }} />
                Tap any screenshot to zoom
              </span>
            </div>
            <div className="screenshots-row">
              {app.screenshots.map((src, i) => (
                <img
                  key={i}
                  src={getScreenshotPreview(src)}
                  alt={`${app.name} preview ${i + 1}`}
                  className="screenshot-img"
                  loading="lazy"
                  onError={(e) => {
                    if (src && e.currentTarget.src !== src) {
                      e.currentTarget.src = src;
                    }
                  }}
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
            <p
              className={!descExpanded && isLongDesc ? 'desc-clamped' : ''}
              style={{ whiteSpace: 'pre-line', color: 'var(--text-muted)', fontSize: 14 }}
            >
              {app.description}
            </p>
            {isLongDesc && (
              <button
                type="button"
                className="read-more-btn"
                onClick={() => setDescExpanded((v) => !v)}
              >
                {descExpanded ? 'Show less' : 'Read more'}
                <i className={`fa-solid ${descExpanded ? 'fa-chevron-up' : 'fa-chevron-down'}`} style={{ fontSize: 11 }} />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="details-card">
        <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 14 }}>
          Ratings &amp; Reviews ({reviewList.length})
        </h3>

        <form onSubmit={handleReviewSubmit} style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 10, alignItems: 'center' }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)', marginRight: 4 }}>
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
                  fontSize: 19,
                  color: star <= rating ? '#f59e0b' : 'var(--text-muted)'
                }}
                aria-label={`Rate ${star} stars`}
              >
                <i className={`${star <= rating ? 'fa-solid' : 'fa-regular'} fa-star`} />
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
              <i className="fa-solid fa-paper-plane" />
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
                    <i className="fa-solid fa-star" style={{ fontSize: 12 }} /> {rev.rating}.0
                  </span>
                </div>
                <p style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      </div>

      {relatedApps.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <div className="section-head">
            <h2 className="section-title">More Apps on Tejank Verse</h2>
          </div>
          <div className="app-tile-grid">
            {relatedApps.map((item) => (
              <AppCard key={item.id} app={item} onOpen={onOpenApp} />
            ))}
          </div>
        </div>
      )}

      {lightboxImg && (
        <div className="modal-backdrop" onClick={() => setLightboxImg('')}>
          <div style={{ position: 'relative', maxWidth: '94vw', maxHeight: '90vh' }} onClick={(e) => e.stopPropagation()}>
            <button
              className="icon-btn"
              style={{ position: 'absolute', top: -14, right: -14, zIndex: 2 }}
              onClick={() => setLightboxImg('')}
              aria-label="Close preview"
            >
              <i className="fa-solid fa-xmark" />
            </button>
            <img
              src={lightboxImg}
              alt="Full preview"
              style={{ maxWidth: '92vw', maxHeight: '86vh', borderRadius: 16, objectFit: 'contain' }}
            />
          </div>
        </div>
      )}

      {installHelpOpen && (
        <div className="modal-backdrop" onClick={() => setInstallHelpOpen(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ fontSize: 18, fontWeight: 800 }}>
                <i className="fa-brands fa-android" style={{ color: 'var(--success)', marginRight: 8 }} />
                How to Install APK
              </h3>
              <button className="icon-btn" onClick={() => setInstallHelpOpen(false)} aria-label="Close">
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
            <ol style={{ paddingLeft: 20, display: 'grid', gap: 10, fontSize: 13.5, color: 'var(--text-muted)' }}>
              <li><strong style={{ color: 'var(--text)' }}>Open the downloaded APK</strong> from your browser&apos;s Downloads tab or notification bar.</li>
              <li>If Android asks, tap <strong style={{ color: 'var(--text)' }}>Settings → Allow from this source</strong> (one-time only).</li>
              <li>Tap <strong style={{ color: 'var(--text)' }}>Install</strong> and enjoy <strong>{app.name}</strong>!</li>
            </ol>
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: 16 }}
              onClick={() => setInstallHelpOpen(false)}
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
