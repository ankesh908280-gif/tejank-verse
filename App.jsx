import React, { useEffect, useMemo, useState } from 'react';
import { CATEGORIES, STORE_INFO } from './config';
import {
  subscribeStoreData,
  subscribeAuth,
  checkIsAdmin,
  isDemoMode,
  switchDemoRole,
  logoutUser,
  getSavedProfile
} from './storeService';
import { formatCount } from './helpers';
import AppCard from './AppCard';
import CategoryIcon from './CategoryIcon';
import AuthModal from './AuthModal';
import AppDetailsView from './AppDetailsView';
import SubmitAppView from './SubmitAppView';
import DeveloperPortalView from './DeveloperPortalView';
import AdminPanelView from './AdminPanelView';
import ProfileView, { UserAvatar } from './ProfileView';
import brandLogoImg from './brand-logo.webp';
import heroBannerImg from './hero-banner.webp';
import emptyStateImg from './empty-state.webp';

const SAVED_APPS_KEY = 'tejank_verse_saved_apps_v1';

function parseHash() {
  const raw = (window.location.hash || '#home').replace(/^#/, '');
  if (raw.startsWith('app/')) {
    return { view: 'details', slug: raw.slice(4) };
  }
  if (raw.startsWith('creator/')) {
    return { view: 'creator', slug: decodeURIComponent(raw.slice(8)) };
  }
  const allowed = [
    'home',
    'apps',
    'search',
    'categories',
    'trending',
    'toprated',
    'submit',
    'dev',
    'admin',
    'howto',
    'profile'
  ];
  return { view: allowed.includes(raw) ? raw : 'home', slug: '' };
}

export default function App() {
  const [route, setRoute] = useState(parseHash);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('tejank_verse_theme') || 'dark';
    } catch {
      return 'dark';
    }
  });
  const [store, setStore] = useState({
    apps: [],
    submissions: [],
    reviews: {},
    downloadsDaily: {},
    settings: { broadcast: '', siteTagline: STORE_INFO.tagline },
    admins: {},
    profiles: {}
  });
  const [creatorFallbackName, setCreatorFallbackName] = useState('');
  const [user, setUser] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('latest');
  const [editingApp, setEditingApp] = useState(null);
  const [savedAppIds, setSavedAppIds] = useState(() => {
    try {
      const raw = localStorage.getItem(SAVED_APPS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [toast, setToast] = useState('');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('tejank_verse_theme', theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  useEffect(() => {
    const unsubStore = subscribeStoreData((data) => setStore(data));
    const unsubAuth = subscribeAuth((u) => setUser(u));
    const onHash = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHash);
    return () => {
      unsubStore();
      unsubAuth();
      window.removeEventListener('hashchange', onHash);
    };
  }, []);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  }

  function navigate(view, slug = '') {
    if (view !== 'submit') {
      setEditingApp(null);
    }
    const nextHash =
      view === 'details' && slug
        ? `#app/${slug}`
        : view === 'creator' && slug
        ? `#creator/${encodeURIComponent(slug)}`
        : `#${view}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      setRoute({ view, slug });
    }
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  }

  function openApp(app) {
    setMobileSearchOpen(false);
    navigate('details', app.slug || app.id);
  }

  function handleEditApp(app) {
    setEditingApp(app);
    const nextHash = '#submit';
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      setRoute({ view: 'submit', slug: '' });
    }
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  }

  function toggleSaveApp(appId) {
    if (!appId) return;
    setSavedAppIds((prev) => {
      const exists = prev.includes(appId);
      const next = exists ? prev.filter((id) => id !== appId) : [appId, ...prev];
      try {
        localStorage.setItem(SAVED_APPS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      showToast(exists ? 'Removed from Saved Apps' : 'Saved to your Profile');
      return next;
    });
  }

  function handleSearchChange(val) {
    setSearchQuery(val);
    if (route.view !== 'search' && val.trim()) {
      navigate('search');
    }
  }

  const isAdmin = checkIsAdmin(user, store.admins);
  const pendingCount = store.submissions.filter((s) => s.status === 'pending').length;

  const totalDownloads = useMemo(
    () => store.apps.reduce((sum, a) => sum + (Number(a.downloads) || 0), 0),
    [store.apps]
  );

  const topRatedApps = useMemo(
    () => [...store.apps].sort((a, b) => (b.ratingAvg || 0) - (a.ratingAvg || 0)).slice(0, 10),
    [store.apps]
  );

  const trendingApps = useMemo(
    () =>
      [...store.apps]
        .sort((a, b) => (b.trending ? 1 : 0) - (a.trending ? 1 : 0) || (b.downloads || 0) - (a.downloads || 0))
        .slice(0, 10),
    [store.apps]
  );

  const filteredApps = useMemo(() => {
    let list = [...store.apps];
    if (selectedCategory !== 'all') {
      list = list.filter((a) => a.category === selectedCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          (a.developerName || '').toLowerCase().includes(q) ||
          (a.packageName || '').toLowerCase().includes(q) ||
          (a.tagline || '').toLowerCase().includes(q) ||
          (a.category || '').toLowerCase().includes(q)
      );
    }
    if (sortBy === 'downloads') list.sort((a, b) => (b.downloads || 0) - (a.downloads || 0));
    else if (sortBy === 'rating') list.sort((a, b) => (b.ratingAvg || 0) - (a.ratingAvg || 0));
    else if (sortBy === 'size') list.sort((a, b) => (a.sizeMB || 0) - (b.sizeMB || 0));
    else list.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
    return list;
  }, [store.apps, selectedCategory, searchQuery, sortBy]);

  const activeApp = useMemo(
    () => store.apps.find((a) => a.slug === route.slug || a.id === route.slug),
    [store.apps, route.slug]
  );

  async function handleLogout() {
    await logoutUser();
    setUser(null);
    showToast('Signed out successfully');
    if (route.view === 'admin') navigate('home');
  }

  return (
    <div className="app-shell">
      {/* Desktop Sidebar */}
      <aside className="sidebar" aria-label="Primary Navigation">
        <div className="brand-box" onClick={() => navigate('home')}>
          <img src={brandLogoImg} alt="Tejank Verse" className="brand-logo-img" />
          <div>
            <div className="brand-title">{STORE_INFO.name}</div>
            <div className="brand-sub">by {STORE_INFO.developer}</div>
          </div>
        </div>

        <div className="nav-group-label">Discover</div>
        <button className={`nav-item ${route.view === 'home' ? 'active' : ''}`} onClick={() => navigate('home')}>
          <i className="fa-solid fa-house nav-fa" /> Home
        </button>
        <button className={`nav-item ${route.view === 'apps' ? 'active' : ''}`} onClick={() => navigate('apps')}>
          <i className="fa-solid fa-grip nav-fa" /> All Apps
          <span className="nav-badge">{store.apps.length}</span>
        </button>
        <button className={`nav-item ${route.view === 'categories' ? 'active' : ''}`} onClick={() => navigate('categories')}>
          <i className="fa-solid fa-compass nav-fa" /> Categories
        </button>
        <button className={`nav-item ${route.view === 'trending' ? 'active' : ''}`} onClick={() => navigate('trending')}>
          <i className="fa-solid fa-fire nav-fa" /> Trending
        </button>
        <button className={`nav-item ${route.view === 'toprated' ? 'active' : ''}`} onClick={() => navigate('toprated')}>
          <i className="fa-solid fa-trophy nav-fa" /> Top Rated
        </button>

        <div className="nav-group-label">Developers</div>
        <button
          className={`nav-item ${route.view === 'submit' ? 'active' : ''}`}
          onClick={() => {
            setEditingApp(null);
            navigate('submit');
          }}
        >
          <i className="fa-solid fa-cloud-arrow-up nav-fa" /> Upload APK
        </button>
        <button className={`nav-item ${route.view === 'dev' ? 'active' : ''}`} onClick={() => navigate('dev')}>
          <i className="fa-solid fa-chart-column nav-fa" /> Dev Studio
        </button>
        {isAdmin && (
          <button className={`nav-item ${route.view === 'admin' ? 'active' : ''}`} onClick={() => navigate('admin')}>
            <i className="fa-solid fa-shield-halved nav-fa" /> Admin Panel
            {pendingCount > 0 && <span className="nav-badge warn">{pendingCount}</span>}
          </button>
        )}

        <div className="nav-group-label">More</div>
        <button className={`nav-item ${route.view === 'howto' ? 'active' : ''}`} onClick={() => navigate('howto')}>
          <i className="fa-solid fa-circle-question nav-fa" /> How to Install
        </button>
        <button className={`nav-item ${route.view === 'profile' ? 'active' : ''}`} onClick={() => navigate('profile')}>
          <i className="fa-solid fa-user nav-fa" /> Profile
        </button>

        <div className="sidebar-footer">
          <button
            className="nav-item"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          >
            <i className={`fa-solid ${theme === 'dark' ? 'fa-sun' : 'fa-moon'} nav-fa`} />
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </button>
          {user ? (
            <button className="nav-item" onClick={handleLogout}>
              <i className="fa-solid fa-right-from-bracket nav-fa" /> Sign Out
            </button>
          ) : (
            <button className="btn btn-primary" onClick={() => setAuthModalOpen(true)}>
              <i className="fa-solid fa-right-to-bracket" /> Login / Sign Up
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="main-area">
        <header className="topbar">
          <div className="mobile-brand" onClick={() => navigate('home')}>
            <img
              src={brandLogoImg}
              alt="Tejank Verse"
              className="brand-logo-img"
              style={{ width: 32, height: 32, borderRadius: 9 }}
            />
            <span>{STORE_INFO.name}</span>
          </div>

          <div className="topbar-search">
            <i className="fa-solid fa-magnifying-glass" style={{ fontSize: 14, color: 'var(--text-muted)' }} />
            <input
              type="search"
              placeholder="Search apps, games, developers..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              aria-label="Search apps"
            />
          </div>

          <div className="topbar-actions">
            <button
              className="icon-btn mobile-search-btn"
              onClick={() => setMobileSearchOpen((o) => !o)}
              aria-label="Search apps"
              title="Search apps"
            >
              <i className={`fa-solid ${mobileSearchOpen ? 'fa-xmark' : 'fa-magnifying-glass'}`} />
            </button>

            <button
              className="icon-btn"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label="Toggle theme"
              title="Toggle Light/Dark theme"
            >
              <i className={`fa-solid ${theme === 'dark' ? 'fa-sun' : 'fa-moon'}`} />
            </button>

            {user ? (
              <button
                className="btn btn-secondary btn-sm btn-nowrap"
                style={{ paddingLeft: 6 }}
                onClick={() => navigate('profile')}
              >
                <UserAvatar
                  profile={{ ...getSavedProfile(user.uid, user), ...(store.profiles?.[user.uid] || {}) }}
                  size={22}
                />
                {user.displayName?.split(' ')[0] || 'Account'}
              </button>
            ) : (
              <button className="btn btn-primary btn-sm btn-nowrap" onClick={() => setAuthModalOpen(true)}>
                <i className="fa-solid fa-right-to-bracket" /> Sign In
              </button>
            )}
          </div>
        </header>

        {/* Expandable Full-Width Mobile Search Bar */}
        {mobileSearchOpen && (
          <div className="mobile-search-bar">
            <div className="mobile-search-input-wrap">
              <i className="fa-solid fa-magnifying-glass" style={{ color: 'var(--text-muted)', fontSize: 14 }} />
              <input
                type="search"
                autoFocus
                placeholder="Search apps, developers, packages..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                aria-label="Search apps on mobile"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="mobile-search-clear"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  <i className="fa-solid fa-circle-xmark" />
                </button>
              )}
            </div>
          </div>
        )}

        {isDemoMode() && (
          <div className="demo-bar">
            <span>
              <strong>Preview Mode:</strong> Add Firebase &amp; Worker keys in <code>config.js</code> for live data. Test roles:
            </span>
            <div className="demo-pills">
              {[
                { id: 'guest', label: 'Guest' },
                { id: 'user', label: 'User' },
                { id: 'developer', label: 'Developer' },
                { id: 'admin', label: 'Admin' }
              ].map((r) => {
                const isAct = (r.id === 'guest' && !user) || (user && user.role === r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    className={`demo-pill ${isAct ? 'active' : ''}`}
                    onClick={() => {
                      const nextU = switchDemoRole(r.id);
                      setUser(nextU);
                      showToast(`Viewing as ${r.label}`);
                    }}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {store.settings?.broadcast && (
          <div className="broadcast-bar">
            <i className="fa-solid fa-bullhorn" style={{ color: 'var(--accent)', flexShrink: 0 }} />
            <span>{store.settings.broadcast}</span>
          </div>
        )}

        <main className="page-container">
          {/* HOME VIEW */}
          {route.view === 'home' && (
            <div>
              <section className="hero-card hero-card-v3">
                <div className="hero-content">
                  <span className="hero-pill">
                    <i className="fa-solid fa-shield-halved" /> Indie Android App Store • Free &amp; Safe
                  </span>
                  <h1>{STORE_INFO.name}</h1>
                  <p>
                    {store.settings?.siteTagline || STORE_INFO.tagline}. Discover indie Android
                    apps or publish your own APK up to {STORE_INFO.maxApkSizeMB} MB — 100% free &amp;
                    security checked.
                  </p>
                  <div className="hero-actions">
                    <button className="btn hero-btn-white" onClick={() => navigate('apps')}>
                      <i className="fa-solid fa-compass" /> Explore All Apps
                    </button>
                    <button
                      className="btn hero-btn-glass"
                      onClick={() => {
                        setEditingApp(null);
                        navigate('submit');
                      }}
                    >
                      <i className="fa-solid fa-cloud-arrow-up" /> Publish Your APK
                    </button>
                  </div>
                  <div className="hero-stats" style={{ marginTop: 18 }}>
                    <div className="hero-stat-box">
                      <strong>{store.apps.length}</strong>
                      <span>Verified {store.apps.length === 1 ? 'APK' : 'APKs'}</span>
                    </div>
                    <div className="hero-stat-box">
                      <strong>{formatCount(totalDownloads)}</strong>
                      <span>Downloads</span>
                    </div>
                  </div>
                </div>
                <div className="hero-art-wrap">
                  <img src={heroBannerImg} alt="Tejank Verse Indie Store" className="hero-art-img" />
                </div>
              </section>

              {/* Quick Categories */}
              <div className="chip-row" style={{ marginBottom: 8 }}>
                <button
                  className={`chip ${selectedCategory === 'all' ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedCategory('all');
                    navigate('apps');
                  }}
                >
                  All Categories
                </button>
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    className="chip"
                    onClick={() => {
                      setSelectedCategory(cat.id);
                      navigate('apps');
                    }}
                  >
                    <CategoryIcon name={cat.icon} size={15} />
                    {cat.name}
                  </button>
                ))}
              </div>

              {/* Deduplicated Home Sections: avoid repeating 1-3 apps across 3 duplicate rows */}
              {store.apps.length <= 3 ? (
                <>
                  <div className="section-head">
                    <h2 className="section-title">
                      <i className="fa-solid fa-wand-magic-sparkles" style={{ color: 'var(--accent)' }} /> Featured &amp; Latest
                      <span className="count-pill">
                        {store.apps.length} {store.apps.length === 1 ? 'app' : 'apps'}
                      </span>
                    </h2>
                    <button className="btn btn-secondary btn-sm btn-nowrap" onClick={() => navigate('apps')}>
                      Browse All
                    </button>
                  </div>
                  {store.apps.length === 0 ? (
                    <div className="details-card empty-state-box" style={{ padding: 32 }}>
                      <img src={emptyStateImg} alt="No apps yet" className="empty-state-img" />
                      <p style={{ color: 'var(--text-muted)', marginBottom: 14 }}>
                        No apps published yet. Be the first developer to upload an APK!
                      </p>
                      <button className="btn btn-primary btn-sm" onClick={() => navigate('submit')}>
                        <i className="fa-solid fa-cloud-arrow-up" /> Upload APK
                      </button>
                    </div>
                  ) : (
                    <div className="app-tile-grid">
                      {store.apps.map((app) => (
                        <AppCard key={app.id} app={app} onOpen={openApp} />
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <>
                  {/* Top Rated */}
                  <div className="section-head">
                    <h2 className="section-title">
                      <i className="fa-solid fa-trophy" style={{ color: '#f59e0b' }} /> Top Rated
                    </h2>
                    <button className="btn btn-secondary btn-sm btn-nowrap" onClick={() => navigate('toprated')}>
                      View All
                    </button>
                  </div>
                  <div className="app-tile-grid">
                    {topRatedApps.slice(0, 5).map((app) => (
                      <AppCard key={app.id} app={app} onOpen={openApp} />
                    ))}
                  </div>

                  {/* Featured & Latest */}
                  <div className="section-head">
                    <h2 className="section-title">
                      Featured &amp; Latest{' '}
                      <span className="count-pill">
                        {store.apps.length} {store.apps.length === 1 ? 'app' : 'apps'}
                      </span>
                    </h2>
                    <button className="btn btn-secondary btn-sm btn-nowrap" onClick={() => navigate('apps')}>
                      Browse All
                    </button>
                  </div>
                  <div className="app-tile-grid">
                    {store.apps.slice(0, 10).map((app) => (
                      <AppCard key={app.id} app={app} onOpen={openApp} />
                    ))}
                  </div>

                  {/* Trending Worldwide */}
                  <div className="section-head">
                    <h2 className="section-title">
                      <i className="fa-solid fa-fire" style={{ color: '#f97316' }} /> Trending Now
                    </h2>
                    <button className="btn btn-secondary btn-sm btn-nowrap" onClick={() => navigate('trending')}>
                      See Trending
                    </button>
                  </div>
                  <div className="app-tile-grid">
                    {trendingApps.slice(0, 5).map((app) => (
                      <AppCard key={app.id} app={app} onOpen={openApp} />
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* ALL APPS / SEARCH VIEW */}
          {(route.view === 'apps' || route.view === 'search') && (
            <div>
              <div className="section-head" style={{ marginTop: 0 }}>
                <h1 className="section-title">
                  {route.view === 'search' ? 'Search Results' : 'All Android APKs'}{' '}
                  <span className="count-pill">
                    {filteredApps.length} {filteredApps.length === 1 ? 'app' : 'apps'}
                  </span>
                </h1>
                <select
                  className="select"
                  style={{ width: 'auto', minWidth: 150 }}
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort apps"
                >
                  <option value="latest">Sort: Latest</option>
                  <option value="downloads">Sort: Downloads</option>
                  <option value="rating">Sort: Top Rated</option>
                  <option value="size">Sort: Smallest</option>
                </select>
              </div>

              <div className="chip-row" style={{ marginBottom: 16 }}>
                <button
                  className={`chip ${selectedCategory === 'all' ? 'active' : ''}`}
                  onClick={() => setSelectedCategory('all')}
                >
                  All
                </button>
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    className={`chip ${selectedCategory === cat.id ? 'active' : ''}`}
                    onClick={() => setSelectedCategory(cat.id)}
                  >
                    <CategoryIcon name={cat.icon} size={14} /> {cat.name}
                  </button>
                ))}
              </div>

              {filteredApps.length === 0 ? (
                <div className="details-card empty-state-box" style={{ padding: 36 }}>
                  <img src={emptyStateImg} alt="No apps found" className="empty-state-img" />
                  <p style={{ color: 'var(--text-muted)' }}>
                    No apps matched your filter. Try clearing the search or choosing another category.
                  </p>
                  <button
                    className="btn btn-secondary btn-sm"
                    style={{ marginTop: 14 }}
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('all');
                    }}
                  >
                    <i className="fa-solid fa-rotate-left" /> Reset Filters
                  </button>
                </div>
              ) : (
                <div className="app-tile-grid">
                  {filteredApps.map((app) => (
                    <AppCard key={app.id} app={app} onOpen={openApp} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CATEGORIES VIEW */}
          {route.view === 'categories' && (
            <div>
              <div className="section-head" style={{ marginTop: 0 }}>
                <h1 className="section-title">
                  Browse Categories <span className="count-pill">{CATEGORIES.length}</span>
                </h1>
              </div>
              <div className="cat-grid">
                {CATEGORIES.map((cat) => {
                  const count = store.apps.filter((a) => a.category === cat.id).length;
                  return (
                    <div
                      key={cat.id}
                      className="cat-card"
                      onClick={() => {
                        setSelectedCategory(cat.id);
                        navigate('apps');
                      }}
                    >
                      <div className="cat-icon-wrap" style={{ background: cat.color }}>
                        <CategoryIcon name={cat.icon} size={22} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 15 }}>{cat.name}</div>
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                          {count} {count === 1 ? 'app' : 'apps'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TRENDING VIEW */}
          {route.view === 'trending' && (
            <div>
              <div className="section-head" style={{ marginTop: 0 }}>
                <h1 className="section-title">
                  <i className="fa-solid fa-fire" style={{ color: '#f97316' }} /> Trending APKs
                </h1>
              </div>
              <div className="app-tile-grid">
                {trendingApps.map((app) => (
                  <AppCard key={app.id} app={app} onOpen={openApp} />
                ))}
              </div>
            </div>
          )}

          {/* TOP RATED VIEW */}
          {route.view === 'toprated' && (
            <div>
              <div className="section-head" style={{ marginTop: 0 }}>
                <h1 className="section-title">
                  <i className="fa-solid fa-trophy" style={{ color: '#f59e0b' }} /> Top Rated APKs
                </h1>
              </div>
              <div className="app-tile-grid">
                {topRatedApps.map((app) => (
                  <AppCard key={app.id} app={app} onOpen={openApp} />
                ))}
              </div>
            </div>
          )}

          {/* APP DETAILS VIEW */}
          {route.view === 'details' && (
            <AppDetailsView
              app={activeApp}
              allApps={store.apps}
              reviews={activeApp ? store.reviews[activeApp.id] : {}}
              user={user}
              isSaved={activeApp ? savedAppIds.includes(activeApp.id) : false}
              onToggleSave={toggleSaveApp}
              onBack={() => navigate('home')}
              onOpenAuth={() => setAuthModalOpen(true)}
              onOpenCreator={(uid, devName) => {
                setCreatorFallbackName(devName || '');
                navigate('creator', uid || devName || 'creator');
              }}
              onOpenApp={openApp}
              onToast={showToast}
            />
          )}

          {/* SUBMIT / UPDATE APK VIEW */}
          {route.view === 'submit' && (
            <SubmitAppView
              user={user}
              editingApp={editingApp}
              onCancelEdit={() => {
                setEditingApp(null);
                navigate('dev');
              }}
              onOpenAuth={() => setAuthModalOpen(true)}
              onSuccess={() => {
                setEditingApp(null);
                navigate('dev');
              }}
              onToast={showToast}
            />
          )}

          {/* DEVELOPER PORTAL VIEW */}
          {route.view === 'dev' && (
            <DeveloperPortalView
              user={user}
              apps={store.apps}
              submissions={store.submissions}
              downloadsDaily={store.downloadsDaily}
              onOpenAuth={() => setAuthModalOpen(true)}
              onNavigate={navigate}
              onOpenApp={openApp}
              onEditApp={handleEditApp}
              onToast={showToast}
            />
          )}

          {/* ADMIN PANEL VIEW */}
          {route.view === 'admin' && (
            <AdminPanelView
              isAdmin={isAdmin}
              apps={store.apps}
              submissions={store.submissions}
              settings={store.settings}
              onToast={showToast}
            />
          )}

          {/* HOW TO INSTALL VIEW */}
          {route.view === 'howto' && (
            <div className="details-card">
              <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 10 }}>
                <i className="fa-solid fa-mobile-screen-button" style={{ color: 'var(--accent)' }} />
                How to Safely Install APKs from {STORE_INFO.name}
              </h1>
              <ol style={{ paddingLeft: 20, display: 'grid', gap: 12, color: 'var(--text-muted)', fontSize: 14.5 }}>
                <li>
                  <strong style={{ color: 'var(--text)' }}>Verified Security Scan:</strong> Every
                  app on {STORE_INFO.name} is scanned for threats and manually reviewed by an admin
                  before going live.
                </li>
                <li>
                  <strong style={{ color: 'var(--text)' }}>Download the APK:</strong> Tap the{' '}
                  <code>DOWNLOAD APK</code> button on any app page to download the verified APK file.
                </li>
                <li>
                  <strong style={{ color: 'var(--text)' }}>Allow Unknown Sources (One-Time):</strong>{' '}
                  Open the downloaded file; if Android prompts, tap <em>Settings → Allow from this source</em>.
                </li>
                <li>
                  <strong style={{ color: 'var(--text)' }}>Install &amp; Enjoy:</strong> Tap Install and
                  launch your app. Leave a rating to help indie developers grow!
                </li>
              </ol>
            </div>
          )}

          {/* PROFILE & CREATOR VIEW */}
          {(route.view === 'profile' || route.view === 'creator') && (
            <ProfileView
              user={user}
              isAdmin={isAdmin}
              apps={store.apps}
              savedAppIds={savedAppIds}
              profiles={store.profiles}
              creatorUid={route.view === 'creator' ? route.slug : ''}
              creatorFallbackName={creatorFallbackName}
              onOpenAuth={() => setAuthModalOpen(true)}
              onNavigate={navigate}
              onOpenApp={openApp}
              onLogout={handleLogout}
              onProfileUpdated={(updated) => {
                setUser((prev) =>
                  prev
                    ? { ...prev, displayName: updated.displayName, photoURL: updated.photoURL }
                    : prev
                );
              }}
              onToast={showToast}
            />
          )}
        </main>

        <footer className="site-footer">
          <strong>{STORE_INFO.name}</strong> • Developed by{' '}
          <strong>{STORE_INFO.developer}</strong>
        </footer>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="mobile-nav" aria-label="Mobile Navigation">
        <button className={route.view === 'home' ? 'active' : ''} onClick={() => navigate('home')}>
          <i className="fa-solid fa-house" style={{ fontSize: 18 }} /> Home
        </button>
        <button className={route.view === 'apps' ? 'active' : ''} onClick={() => navigate('apps')}>
          <i className="fa-solid fa-grip" style={{ fontSize: 18 }} /> Apps
        </button>
        <button
          className={route.view === 'submit' ? 'active' : ''}
          onClick={() => {
            setEditingApp(null);
            navigate('submit');
          }}
        >
          <i className="fa-solid fa-cloud-arrow-up" style={{ fontSize: 18 }} /> Upload
        </button>
        <button className={route.view === 'dev' ? 'active' : ''} onClick={() => navigate('dev')}>
          <i className="fa-solid fa-chart-column" style={{ fontSize: 18 }} /> Studio
        </button>
        {isAdmin ? (
          <button className={route.view === 'admin' ? 'active' : ''} onClick={() => navigate('admin')}>
            <i className="fa-solid fa-shield-halved" style={{ fontSize: 18 }} /> Admin
          </button>
        ) : (
          <button className={route.view === 'categories' ? 'active' : ''} onClick={() => navigate('categories')}>
            <i className="fa-solid fa-compass" style={{ fontSize: 18 }} /> Topics
          </button>
        )}
      </nav>

      {authModalOpen && (
        <AuthModal
          onClose={() => setAuthModalOpen(false)}
          onAuthSuccess={(u) => setUser(u)}
          onToast={showToast}
        />
      )}

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
