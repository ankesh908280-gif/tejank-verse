import React, { useEffect, useState } from 'react';
import { CATEGORIES, STORE_INFO } from './config';
import { uploadAndSubmitApp } from './storeService';
import { formatSizeMB } from './helpers';
import emptyStateImg from './empty-state.webp';

const UPLOAD_STEPS = [
  'SHA-256 Checksum',
  'Streaming APK',
  'Icon & Screenshots',
  'Security & Save'
];

export default function SubmitAppView({
  user,
  editingApp = null,
  onCancelEdit,
  onOpenAuth,
  onSuccess,
  onToast
}) {
  const isUpdate = Boolean(editingApp && editingApp.id);
  const [name, setName] = useState(editingApp?.name || '');
  const [packageName, setPackageName] = useState(editingApp?.packageName || '');
  const [category, setCategory] = useState(editingApp?.category || CATEGORIES[0].id);
  const [version, setVersion] = useState(editingApp?.version || '1.0.0');
  const [minAndroid, setMinAndroid] = useState(editingApp?.minAndroid || 'Android 8.0+');
  const [tagline, setTagline] = useState(editingApp?.tagline || '');
  const [description, setDescription] = useState(editingApp?.description || '');
  const [whatsNew, setWhatsNew] = useState(editingApp?.whatsNew || '');
  const [youtubeUrl, setYoutubeUrl] = useState(editingApp?.youtubeUrl || '');
  const [apkFile, setApkFile] = useState(null);
  const [iconFile, setIconFile] = useState(null);
  const [screenshotFiles, setScreenshotFiles] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [uploadMeta, setUploadMeta] = useState({ step: 0, loadedMB: 0, totalMB: 0, speedMBps: 0 });

  useEffect(() => {
    setName(editingApp?.name || '');
    setPackageName(editingApp?.packageName || '');
    setCategory(editingApp?.category || CATEGORIES[0].id);
    setVersion(editingApp?.version || '1.0.0');
    setMinAndroid(editingApp?.minAndroid || 'Android 8.0+');
    setTagline(editingApp?.tagline || '');
    setDescription(editingApp?.description || '');
    setWhatsNew(editingApp?.whatsNew || '');
    setYoutubeUrl(editingApp?.youtubeUrl || '');
    setApkFile(null);
    setIconFile(null);
    setScreenshotFiles([]);
    setError('');
  }, [editingApp?.id]);

  if (!user) {
    return (
      <div className="form-card empty-state-box" style={{ padding: 36 }}>
        <img src={emptyStateImg} alt="Upload APK" className="empty-state-img" />
        <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8 }}>
          Publish Your Android App on {STORE_INFO.name}
        </h2>
        <p style={{ color: 'var(--text-muted)', maxWidth: 460, margin: '0 auto 18px' }}>
          Sign in with your developer account to upload APKs up to {STORE_INFO.maxApkSizeMB} MB,
          get automatic security verification, and track live downloads.
        </p>
        <button className="btn btn-primary" onClick={onOpenAuth}>
          <i className="fa-solid fa-right-to-bracket" /> Sign In to Upload APK
        </button>
      </div>
    );
  }

  function handleApkChange(e) {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.apk')) {
      setError('Only valid .apk files are allowed.');
      setApkFile(null);
      return;
    }
    if (file.size > STORE_INFO.maxApkBytes) {
      setError(`APK exceeds the ${STORE_INFO.maxApkSizeMB} MB upload limit.`);
      setApkFile(null);
      return;
    }
    setApkFile(file);
  }

  function handleIconChange(e) {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > STORE_INFO.maxIconBytes) {
      setError('App icon must be under 2 MB.');
      return;
    }
    setIconFile(file);
  }

  function handleScreenshotsChange(e) {
    setError('');
    const files = Array.from(e.target.files || []).slice(0, STORE_INFO.maxScreenshots);
    const oversized = files.find((f) => f.size > STORE_INFO.maxScreenshotBytes);
    if (oversized) {
      setError('Each screenshot must be under 5 MB.');
      return;
    }
    setScreenshotFiles(files);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!isUpdate && !apkFile) {
      setError('Please select an Android .apk file (max 100 MB).');
      return;
    }
    setBusy(true);
    setProgress(4);
    setStatusText(isUpdate ? 'Preparing app update...' : 'Preparing upload...');
    setUploadMeta({
      step: 0,
      loadedMB: 0,
      totalMB: apkFile ? apkFile.size / (1024 * 1024) : 0,
      speedMBps: 0
    });
    try {
      await uploadAndSubmitApp(
        {
          name,
          packageName,
          category,
          version,
          minAndroid,
          tagline,
          description,
          whatsNew,
          youtubeUrl,
          apkFile,
          iconFile,
          screenshotFiles,
          editingApp
        },
        user,
        (pct, text, meta) => {
          setProgress(pct);
          setStatusText(text);
          if (meta) setUploadMeta((prev) => ({ ...prev, ...meta }));
        }
      );
      onToast?.(
        isUpdate
          ? 'App update submitted! Downloads & ratings will stay intact after approval.'
          : 'App submitted! Sent for Admin approval.'
      );
      setApkFile(null);
      setIconFile(null);
      setScreenshotFiles([]);
      onSuccess?.();
    } catch (err) {
      setError(err.message || 'Failed to upload APK');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="section-head" style={{ marginTop: 0, flexWrap: 'wrap' }}>
        <div>
          <h1 className="section-title">
            {isUpdate ? `Update App: ${editingApp.name}` : 'Submit New Android APK'}
          </h1>
          <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 4 }}>
            {isUpdate
              ? 'Update APK, version, or details — your existing downloads, ratings & reviews stay 100% safe.'
              : `Direct upload up to ${STORE_INFO.maxApkSizeMB} MB • Automatic Security Scan • Admin Review`}
          </p>
        </div>
        {isUpdate && (
          <button type="button" className="btn btn-secondary btn-sm btn-nowrap" onClick={onCancelEdit}>
            <i className="fa-solid fa-xmark" /> Cancel Update
          </button>
        )}
      </div>

      {isUpdate && (
        <div className="update-notice-bar">
          <i className="fa-solid fa-shield-halved" />
          <span>
            Updating <strong>{editingApp.name}</strong> (currently v{editingApp.version}). Leave APK, Icon, or Screenshots empty to keep your existing files!
          </span>
        </div>
      )}

      <form className="form-card" onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="field">
            <label>App Name *</label>
            <input
              className="input"
              required
              placeholder="e.g. Study Pro Timer"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="field">
            <label>Package Name *</label>
            <input
              className="input"
              required
              placeholder="e.g. com.yourname.studypro"
              value={packageName}
              onChange={(e) => setPackageName(e.target.value)}
            />
          </div>

          <div className="field">
            <label>Category *</label>
            <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>Version *</label>
            <input
              className="input"
              required
              placeholder="e.g. 2.5.0"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
            />
          </div>

          <div className="field">
            <label>Minimum Android</label>
            <input
              className="input"
              placeholder="Android 8.0+"
              value={minAndroid}
              onChange={(e) => setMinAndroid(e.target.value)}
            />
          </div>

          <div className="field">
            <label>YouTube Preview URL (Optional)</label>
            <input
              className="input"
              placeholder="https://youtube.com/watch?v=..."
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label>Short Tagline *</label>
          <input
            className="input"
            required
            maxLength={100}
            placeholder="One crisp line explaining what your app does"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
          />
        </div>

        <div className="field">
          <label>Full Description *</label>
          <textarea
            className="textarea"
            rows={4}
            required
            placeholder="Key features, permissions used, and why users will love your app..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="field">
          <label>What&apos;s New (Changelog)</label>
          <textarea
            className="textarea"
            rows={2}
            placeholder="• Bug fixes and new features"
            value={whatsNew}
            onChange={(e) => setWhatsNew(e.target.value)}
          />
        </div>

        <div className="field">
          <label>
            Android APK File ({isUpdate ? 'Optional — leave empty to keep current APK' : `Required • Max ${STORE_INFO.maxApkSizeMB} MB`})
          </label>
          <label className="upload-zone">
            <input
              type="file"
              accept=".apk,application/vnd.android.package-archive"
              style={{ display: 'none' }}
              onChange={handleApkChange}
            />
            <i className="fa-solid fa-cloud-arrow-up" style={{ fontSize: 26, color: 'var(--accent)', marginBottom: 6 }} />
            <div style={{ fontWeight: 700, fontSize: 14 }}>
              {apkFile
                ? `${apkFile.name} (${formatSizeMB(apkFile.size, true)})`
                : isUpdate
                ? `Tap to upload a NEW .apk (or leave empty to keep v${editingApp.version})`
                : `Tap to choose .apk file (up to ${STORE_INFO.maxApkSizeMB} MB)`}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
              Automatically hashed (SHA-256) and security verified
            </div>
          </label>
        </div>

        <div className="form-grid">
          <div className="field">
            <label>App Icon ({isUpdate ? 'Optional — keep current' : 'PNG/JPG/WebP • Max 2 MB'})</label>
            <input type="file" accept="image/*" className="input" onChange={handleIconChange} />
          </div>
          <div className="field">
            <label>Screenshots ({isUpdate ? 'Optional — replace all' : `Up to ${STORE_INFO.maxScreenshots} images`})</label>
            <input
              type="file"
              accept="image/*"
              multiple
              className="input"
              onChange={handleScreenshotsChange}
            />
          </div>
        </div>

        {error && (
          <div
            style={{
              background: 'var(--danger-soft)',
              color: 'var(--danger)',
              padding: '10px 14px',
              borderRadius: 12,
              fontSize: 13,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 14
            }}
          >
            <i className="fa-solid fa-triangle-exclamation" /> {error}
          </div>
        )}

        {busy && (
          <div className="live-upload-card">
            <div className="live-upload-head">
              <span className="live-upload-status">
                <i className="fa-solid fa-spinner spin" />
                {statusText}
              </span>
              <strong style={{ color: 'var(--accent)', fontSize: 15 }}>{progress}%</strong>
            </div>
            <div className="progress-track">
              <div className="progress-fill animated" style={{ width: `${progress}%` }} />
            </div>
            <div className="live-upload-meta">
              <span>
                {uploadMeta.step === 1 && uploadMeta.totalMB > 0
                  ? `${uploadMeta.loadedMB.toFixed(2)} MB / ${uploadMeta.totalMB.toFixed(2)} MB${uploadMeta.speedMBps > 0.05 ? ` • ${uploadMeta.speedMBps.toFixed(2)} MB/s` : ''}`
                  : 'Upload is running smoothly — please do not close or press back.'}
              </span>
            </div>
            <div className="upload-steps-row">
              {UPLOAD_STEPS.map((label, idx) => {
                const done = uploadMeta.step > idx;
                const active = uploadMeta.step === idx;
                return (
                  <span
                    key={label}
                    className={`upload-step-pill ${done ? 'done' : active ? 'active' : ''}`}
                  >
                    {done && <i className="fa-solid fa-check" style={{ marginRight: 4 }} />}
                    {label}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <span style={{ fontSize: 12.5, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <i className="fa-solid fa-shield-halved" style={{ color: 'var(--success)' }} /> Original &amp; indie APKs only
          </span>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            <i className="fa-solid fa-circle-check" />
            {busy
              ? `Uploading (${progress}%)...`
              : isUpdate
              ? 'Submit App Update'
              : 'Upload & Submit for Approval'}
          </button>
        </div>
      </form>
    </div>
  );
}
