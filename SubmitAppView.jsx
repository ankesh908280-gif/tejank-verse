import React, { useState } from 'react';
import { UploadCloud, ShieldCheck, AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { CATEGORIES, STORE_INFO } from './config';
import { uploadAndSubmitApp } from './storeService';
import { formatSizeMB } from './helpers';

const UPLOAD_STEPS = [
  'SHA-256 Checksum',
  'Streaming APK',
  'Icon & Screenshots',
  'VirusTotal & Save'
];

export default function SubmitAppView({ user, onOpenAuth, onSuccess, onToast }) {
  const [name, setName] = useState('');
  const [packageName, setPackageName] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0].id);
  const [version, setVersion] = useState('1.0.0');
  const [minAndroid, setMinAndroid] = useState('Android 8.0+');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [whatsNew, setWhatsNew] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [apkFile, setApkFile] = useState(null);
  const [iconFile, setIconFile] = useState(null);
  const [screenshotFiles, setScreenshotFiles] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [uploadMeta, setUploadMeta] = useState({ step: 0, loadedMB: 0, totalMB: 0, speedMBps: 0 });

  if (!user) {
    return (
      <div className="form-card" style={{ textAlign: 'center', padding: 40 }}>
        <UploadCloud size={44} color="var(--accent)" style={{ marginBottom: 12 }} />
        <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8 }}>
          Publish Your Android App on {STORE_INFO.name}
        </h2>
        <p style={{ color: 'var(--text-muted)', maxWidth: 460, margin: '0 auto 18px' }}>
          Sign in with your developer account to upload APKs up to {STORE_INFO.maxApkSizeMB} MB,
          get automatic VirusTotal verification, and track live downloads.
        </p>
        <button className="btn btn-primary" onClick={onOpenAuth}>
          Sign In to Upload APK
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
    if (!apkFile) {
      setError('Please select an Android .apk file (max 100 MB).');
      return;
    }
    setBusy(true);
    setProgress(4);
    setStatusText('Preparing upload...');
    setUploadMeta({ step: 0, loadedMB: 0, totalMB: apkFile.size / (1024 * 1024), speedMBps: 0 });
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
          screenshotFiles
        },
        user,
        (pct, text, meta) => {
          setProgress(pct);
          setStatusText(text);
          if (meta) setUploadMeta((prev) => ({ ...prev, ...meta }));
        }
      );
      onToast?.('App submitted! VirusTotal scan attached & sent for Admin approval.');
      setName('');
      setPackageName('');
      setTagline('');
      setDescription('');
      setWhatsNew('');
      setYoutubeUrl('');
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
      <div className="section-head" style={{ marginTop: 0 }}>
        <div>
          <h1 className="section-title">Submit New Android APK</h1>
          <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 4 }}>
            Direct upload up to {STORE_INFO.maxApkSizeMB} MB → GitHub Releases + Auto VirusTotal Scan → Admin Review
          </p>
        </div>
      </div>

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
              placeholder="e.g. 1.0.0"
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
            placeholder="• Initial release on Tejank Verse"
            value={whatsNew}
            onChange={(e) => setWhatsNew(e.target.value)}
          />
        </div>

        <div className="field">
          <label>Android APK File (Required • Max {STORE_INFO.maxApkSizeMB} MB) *</label>
          <label className="upload-zone">
            <input
              type="file"
              accept=".apk,application/vnd.android.package-archive"
              style={{ display: 'none' }}
              onChange={handleApkChange}
            />
            <UploadCloud size={26} color="var(--accent)" style={{ marginBottom: 6 }} />
            <div style={{ fontWeight: 700, fontSize: 14 }}>
              {apkFile
                ? `${apkFile.name} (${formatSizeMB(apkFile.size, true)})`
                : `Click to choose .apk file (up to ${STORE_INFO.maxApkSizeMB} MB)`}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
              Automatically hashed (SHA-256) and scanned via VirusTotal v3
            </div>
          </label>
        </div>

        <div className="form-grid">
          <div className="field">
            <label>App Icon (PNG/JPG/WebP • Max 2 MB)</label>
            <input type="file" accept="image/*" className="input" onChange={handleIconChange} />
          </div>
          <div className="field">
            <label>Screenshots (Up to {STORE_INFO.maxScreenshots} images)</label>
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
            <AlertTriangle size={16} /> {error}
          </div>
        )}

        {busy && (
          <div className="live-upload-card">
            <div className="live-upload-head">
              <span className="live-upload-status">
                <Loader2 size={16} className="spin" />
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
                    {done ? '✓ ' : active ? '• ' : ''}
                    {label}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <span style={{ fontSize: 12.5, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={15} color="var(--success)" /> Original & indie APKs only (No cracked/malware apps)
          </span>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            <CheckCircle2 size={16} />
            {busy ? `Uploading (${progress}%)...` : 'Upload & Submit for Approval'}
          </button>
        </div>
      </form>
    </div>
  );
}
