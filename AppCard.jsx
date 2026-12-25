import React from 'react';
import { formatSizeMB, getOptimizedImage } from './helpers';

export default function AppCard({ app, onOpen }) {
  return (
    <article
      className="app-tile"
      onClick={() => onOpen(app)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onOpen(app)}
    >
      <div className="app-tile-icon-wrap">
        <img
          src={getOptimizedImage(app.iconUrl, 192, 192)}
          alt={app.name}
          className="app-tile-icon"
          loading="lazy"
          onError={(e) => {
            if (app.iconUrl && e.currentTarget.src !== app.iconUrl) {
              e.currentTarget.src = app.iconUrl;
            }
          }}
        />
      </div>
      <div className="app-tile-name" title={app.name}>
        {app.name}
      </div>
      <div className="app-tile-meta">
        <span className="meta-star">
          {Number(app.ratingAvg || 0).toFixed(1)}
          <i className="fa-solid fa-star" style={{ fontSize: 10 }} />
        </span>
        <span className="app-tile-dot">•</span>
        <span>{formatSizeMB(app.sizeMB)}</span>
      </div>
    </article>
  );
}
