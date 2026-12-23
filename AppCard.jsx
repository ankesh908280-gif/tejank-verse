import React from 'react';
import { Star, ShieldCheck, Download } from 'lucide-react';
import { formatCount, formatSizeMB, getOptimizedImage } from '../utils/helpers';

export default function AppCard({ app, onOpen }) {
  return (
    <article
      className="app-card"
      onClick={() => onOpen(app)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onOpen(app)}
    >
      <div className="app-card-top">
        <img
          src={getOptimizedImage(app.iconUrl, 160, 160)}
          alt={app.name}
          className="app-icon"
          loading="lazy"
        />
        <div style={{ minWidth: 0 }}>
          <div className="app-name">{app.name}</div>
          <div className="app-dev">{app.developerName}</div>
          <div style={{ marginTop: 5 }}>
            <span className={`vt-badge ${app.vtStatus || 'clean'}`}>
              <ShieldCheck size={12} />
              {app.vtStatus === 'flagged'
                ? 'Review Needed'
                : app.vtStatus === 'scanning'
                ? 'Scanning'
                : 'VT Verified'}
            </span>
          </div>
        </div>
      </div>

      <p className="app-tagline">{app.tagline || app.description}</p>

      <div className="app-meta-row">
        <span className="meta-star">
          <Star size={13} fill="currentColor" />
          {Number(app.ratingAvg || 0).toFixed(1)}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <Download size={12} />
          {formatCount(app.downloads)}
        </span>
        <span>{formatSizeMB(app.sizeMB)}</span>
      </div>
    </article>
  );
}
