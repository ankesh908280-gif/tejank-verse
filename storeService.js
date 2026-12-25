import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import {
  getDatabase,
  ref,
  onValue,
  set,
  update,
  remove,
  push,
  runTransaction,
  get
} from 'firebase/database';
import {
  FIREBASE_CONFIG,
  IS_DEMO_MODE,
  WORKER_URL,
  ADMIN_EMAILS
} from './config';
import {
  DEMO_USERS,
  INITIAL_DEMO_APPS,
  INITIAL_DEMO_SUBMISSIONS,
  INITIAL_DEMO_REVIEWS,
  INITIAL_DEMO_DAILY,
  INITIAL_DEMO_SETTINGS
} from './demoData';
import { computeFileSha256, getTodayKey, slugify, makeSvgIcon } from './helpers';

const STORAGE_KEY = 'tejank_verse_demo_state_v1';
const PROFILE_STORAGE_KEY = 'tejank_verse_profiles_v1';

let fbApp = null;
let fbAuth = null;
let fbDb = null;

if (!IS_DEMO_MODE) {
  fbApp = getApps().length ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
  fbAuth = getAuth(fbApp);
  fbDb = getDatabase(fbApp);
}

function loadLocalProfiles() {
  try {
    return JSON.parse(localStorage.getItem(PROFILE_STORAGE_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

function saveLocalProfile(uid, profile) {
  try {
    const all = loadLocalProfiles();
    all[uid] = profile;
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota errors
  }
}

export function getSavedProfile(uid, fallbackUser = null) {
  const all = loadLocalProfiles();
  const saved = (uid && all[uid]) || {};
  return {
    displayName: saved.displayName || fallbackUser?.displayName || 'Tejank Member',
    bio: saved.bio || '',
    avatarPreset: saved.avatarPreset || 'rocket',
    photoURL: saved.photoURL || fallbackUser?.photoURL || '',
    instagram: saved.instagram || '',
    github: saved.github || '',
    website: saved.website || ''
  };
}

export async function updateUserProfileData(user, profileData) {
  if (!user?.uid) throw new Error('Please sign in first.');
  const clean = {
    displayName: String(profileData.displayName || user.displayName || 'User').trim(),
    bio: String(profileData.bio || '').trim().slice(0, 180),
    avatarPreset: String(profileData.avatarPreset || 'rocket'),
    photoURL: String(profileData.photoURL || '').trim(),
    instagram: String(profileData.instagram || '').trim(),
    github: String(profileData.github || '').trim(),
    website: String(profileData.website || '').trim(),
    updatedAt: new Date().toISOString()
  };

  saveLocalProfile(user.uid, clean);

  if (!IS_DEMO_MODE && fbAuth?.currentUser) {
    try {
      await updateProfile(fbAuth.currentUser, {
        displayName: clean.displayName,
        photoURL: clean.photoURL || null
      });
    } catch {
      // Non-blocking
    }
    try {
      await set(ref(fbDb, `profiles/${user.uid}`), clean);
    } catch {
      // RTDB rules may restrict profiles node; local + Auth profile still saved
    }
  }
  return clean;
}

function loadDemoState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.apps)) return parsed;
    }
  } catch {
    // Ignore storage read errors
  }
  return {
    apps: INITIAL_DEMO_APPS,
    submissions: INITIAL_DEMO_SUBMISSIONS,
    reviews: INITIAL_DEMO_REVIEWS,
    downloadsDaily: INITIAL_DEMO_DAILY,
    settings: INITIAL_DEMO_SETTINGS,
    profiles: {}
  };
}

let demoState = loadDemoState();
const demoListeners = new Set();

function saveDemoState(next) {
  demoState = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(demoState));
  } catch {
    // Ignore quota errors in demo mode
  }
  demoListeners.forEach((cb) => cb(demoState));
}

export function isDemoMode() {
  return IS_DEMO_MODE;
}

export function checkIsAdmin(user, adminUidMap = {}) {
  if (!user) return false;
  if (IS_DEMO_MODE) return user.role === 'admin';
  const emailMatch = ADMIN_EMAILS.some(
    (e) => e.toLowerCase() === String(user.email || '').toLowerCase()
  );
  return emailMatch || Boolean(adminUidMap?.[user.uid]);
}

export function subscribeStoreData(callback) {
  if (IS_DEMO_MODE) {
    demoListeners.add(callback);
    callback({ ...demoState, profiles: loadLocalProfiles() });
    return () => demoListeners.delete(callback);
  }

  const current = {
    apps: [],
    submissions: [],
    reviews: {},
    downloadsDaily: {},
    settings: { broadcast: '', siteTagline: '' },
    admins: {},
    profiles: loadLocalProfiles()
  };

  const emit = () => callback({ ...current });

  const unsubs = [
    onValue(ref(fbDb, 'apps'), (snap) => {
      const val = snap.val() || {};
      current.apps = Object.entries(val).map(([id, item]) => ({ id, ...item }));
      emit();
    }),
    onValue(ref(fbDb, 'submissions'), (snap) => {
      const val = snap.val() || {};
      current.submissions = Object.entries(val).map(([id, item]) => ({ id, ...item }));
      emit();
    }),
    onValue(ref(fbDb, 'reviews'), (snap) => {
      current.reviews = snap.val() || {};
      emit();
    }),
    onValue(ref(fbDb, 'downloadsDaily'), (snap) => {
      current.downloadsDaily = snap.val() || {};
      emit();
    }),
    onValue(ref(fbDb, 'settings'), (snap) => {
      const val = snap.val() || {};
      current.settings = {
        broadcast: val.broadcast || '',
        siteTagline: val.siteTagline || ''
      };
      emit();
    }),
    onValue(ref(fbDb, 'admins'), (snap) => {
      current.admins = snap.val() || {};
      emit();
    }),
    onValue(
      ref(fbDb, 'profiles'),
      (snap) => {
        current.profiles = { ...loadLocalProfiles(), ...(snap.val() || {}) };
        emit();
      },
      () => {
        // Silently ignore if profiles read rule is not enabled
      }
    )
  ];

  return () => unsubs.forEach((u) => u());
}

export function subscribeAuth(callback) {
  if (IS_DEMO_MODE) {
    let savedRole = 'admin';
    try {
      savedRole = localStorage.getItem('tejank_verse_demo_role') || 'admin';
    } catch {
      savedRole = 'admin';
    }
    callback(savedRole === 'guest' ? null : DEMO_USERS[savedRole] || DEMO_USERS.admin);
    return () => {};
  }
  return onAuthStateChanged(fbAuth, (user) => {
    if (!user) {
      callback(null);
    } else {
      callback({
        uid: user.uid,
        displayName: user.displayName || user.email?.split('@')[0] || 'User',
        email: user.email,
        photoURL: user.photoURL || ''
      });
    }
  });
}

export function switchDemoRole(role) {
  try {
    localStorage.setItem('tejank_verse_demo_role', role);
  } catch {
    // Ignore
  }
  return role === 'guest' ? null : DEMO_USERS[role] || DEMO_USERS.user;
}

export async function loginWithGoogle() {
  if (IS_DEMO_MODE) return switchDemoRole('developer');
  const provider = new GoogleAuthProvider();
  const res = await signInWithPopup(fbAuth, provider);
  return res.user;
}

export async function loginWithEmail(email, password) {
  if (IS_DEMO_MODE) {
    const isAdminEmail = email.toLowerCase().includes('admin');
    return switchDemoRole(isAdminEmail ? 'admin' : 'developer');
  }
  const res = await signInWithEmailAndPassword(fbAuth, email, password);
  return res.user;
}

export async function registerWithEmail(name, email, password) {
  if (IS_DEMO_MODE) {
    return {
      uid: `dev-${Date.now()}`,
      displayName: name || 'Indie Developer',
      email,
      role: 'developer'
    };
  }
  const res = await createUserWithEmailAndPassword(fbAuth, email, password);
  if (name) {
    await updateProfile(res.user, { displayName: name });
  }
  return res.user;
}

export async function logoutUser() {
  if (IS_DEMO_MODE) {
    switchDemoRole('guest');
    return;
  }
  await signOut(fbAuth);
}

export async function recordDownload(appId) {
  const today = getTodayKey();
  if (IS_DEMO_MODE) {
    const nextApps = demoState.apps.map((a) =>
      a.id === appId ? { ...a, downloads: (a.downloads || 0) + 1 } : a
    );
    const prevDaily = demoState.downloadsDaily[appId] || {};
    const nextDaily = {
      ...demoState.downloadsDaily,
      [appId]: {
        ...prevDaily,
        [today]: (prevDaily[today] || 0) + 1
      }
    };
    saveDemoState({ ...demoState, apps: nextApps, downloadsDaily: nextDaily });
    return;
  }

  await runTransaction(ref(fbDb, `apps/${appId}/downloads`), (v) => (v || 0) + 1);
  await runTransaction(ref(fbDb, `downloadsDaily/${appId}/${today}`), (v) => (v || 0) + 1);
}

export async function submitReview(appId, user, rating, comment) {
  const reviewObj = {
    uid: user.uid,
    userName: user.displayName || 'User',
    rating: Number(rating),
    comment: comment.trim(),
    createdAt: new Date().toISOString()
  };

  if (IS_DEMO_MODE) {
    const appReviews = { ...(demoState.reviews[appId] || {}), [user.uid]: reviewObj };
    const list = Object.values(appReviews);
    const avg = Number(
      (list.reduce((s, r) => s + Number(r.rating), 0) / list.length).toFixed(1)
    );
    const nextApps = demoState.apps.map((a) =>
      a.id === appId ? { ...a, ratingAvg: avg, ratingCount: list.length } : a
    );
    saveDemoState({
      ...demoState,
      apps: nextApps,
      reviews: { ...demoState.reviews, [appId]: appReviews }
    });
    return;
  }

  await set(ref(fbDb, `reviews/${appId}/${user.uid}`), reviewObj);
  const snap = await get(ref(fbDb, `reviews/${appId}`));
  const list = Object.values(snap.val() || {});
  const avg = list.length
    ? Number((list.reduce((s, r) => s + Number(r.rating), 0) / list.length).toFixed(1))
    : 0;
  await update(ref(fbDb, `apps/${appId}`), {
    ratingAvg: avg,
    ratingCount: list.length
  });
}

function uploadFileWithXhr(url, file, fileName, idToken, onFileProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const startedAt = Date.now();
    xhr.open('POST', url, true);
    xhr.setRequestHeader('Authorization', `Bearer ${idToken}`);
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    xhr.setRequestHeader('X-File-Name', fileName);
    xhr.setRequestHeader('X-File-Type', file.type || 'application/octet-stream');
    xhr.setRequestHeader('X-File-Size', String(file.size));

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && evt.total > 0) {
        const fraction = Math.min(1, evt.loaded / evt.total);
        const elapsedSec = Math.max(0.2, (Date.now() - startedAt) / 1000);
        const speedMBps = evt.loaded / (1024 * 1024) / elapsedSec;
        onFileProgress?.({
          fraction,
          loadedMB: evt.loaded / (1024 * 1024),
          totalMB: evt.total / (1024 * 1024),
          speedMBps
        });
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const json = JSON.parse(xhr.responseText || '{}');
          resolve(json.url);
        } catch {
          reject(new Error('Invalid server response after upload'));
        }
      } else {
        let msg = xhr.responseText || `Upload failed (${xhr.status})`;
        try {
          const parsed = JSON.parse(xhr.responseText);
          if (parsed?.error) msg = parsed.error;
        } catch {
          // Keep raw message
        }
        reject(new Error(msg));
      }
    };

    xhr.onerror = () => reject(new Error('Network error while uploading file. Please check your connection and retry.'));
    xhr.ontimeout = () => reject(new Error('Upload timed out. Please retry on a stable connection.'));
    xhr.send(file);
  });
}

export async function uploadAndSubmitApp(payload, user, onProgress) {
  const {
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
    editingApp = null
  } = payload;

  const isUpdate = Boolean(editingApp && editingApp.id);
  onProgress?.(6, apkFile ? 'Calculating APK SHA-256 checksum...' : 'Preparing app update...', { step: 0 });
  const sha256 = apkFile ? await computeFileSha256(apkFile) : (editingApp?.sha256 || '');
  const sizeMB = apkFile ? Number((apkFile.size / (1024 * 1024)).toFixed(2)) : Number(editingApp?.sizeMB || 0);
  const slug = isUpdate ? (editingApp.slug || editingApp.id) : `${slugify(name)}-${Date.now().toString(36).slice(-4)}`;

  if (IS_DEMO_MODE) {
    onProgress?.(45, 'Uploading APK & assets to GitHub Releases (Demo)...', { step: 1 });
    await new Promise((r) => setTimeout(r, 300));
    onProgress?.(78, 'Running VirusTotal v3 malware scan...', { step: 3 });
    await new Promise((r) => setTimeout(r, 300));

    const iconUrl = iconFile
      ? URL.createObjectURL(iconFile)
      : makeSvgIcon((name[0] || 'A').toUpperCase(), '#6366f1', '#ec4899');
    const screenshots = (screenshotFiles || []).map((f) => URL.createObjectURL(f));

    const sub = {
      id: `sub-${Date.now()}`,
      slug,
      name: name.trim(),
      packageName: packageName.trim(),
      developerName: user.displayName || 'Developer',
      developerUid: user.uid,
      category,
      version: version.trim(),
      sizeMB,
      minAndroid: minAndroid || 'Android 8.0+',
      tagline: tagline.trim(),
      description: description.trim(),
      whatsNew: whatsNew.trim() || 'Initial release on Tejank Verse.',
      iconUrl,
      screenshots,
      youtubeUrl: youtubeUrl.trim(),
      downloadUrl: `https://github.com/TejankVerse/releases/download/${slug}/${apkFile.name}`,
      sha256,
      vtStatus: 'clean',
      vtStats: { malicious: 0, suspicious: 0, harmless: 69, undetected: 3, total: 72 },
      vtAnalysisId: `demo-vt-${Date.now()}`,
      vtReportUrl: `https://www.virustotal.com/gui/file/${sha256}`,
      status: 'pending',
      adminNote: '',
      submittedAt: new Date().toISOString()
    };

    onProgress?.(100, 'Submitted for Admin approval!', { step: 4 });
    saveDemoState({
      ...demoState,
      submissions: [sub, ...demoState.submissions]
    });
    return sub;
  }

  const idToken = await fbAuth.currentUser.getIdToken(true);

  let apkUrl = editingApp?.downloadUrl || '';
  if (apkFile) {
    onProgress?.(12, `Uploading APK (0.00 / ${sizeMB.toFixed(2)} MB)...`, {
      step: 1,
      loadedMB: 0,
      totalMB: sizeMB,
      speedMBps: 0
    });
    apkUrl = await uploadFileWithXhr(
      `${WORKER_URL}/upload-asset`,
      apkFile,
      `${slug}-v${slugify(version)}.apk`,
      idToken,
      ({ fraction, loadedMB, totalMB, speedMBps }) => {
        const pct = Math.min(70, Math.round(12 + fraction * 58));
        const label =
          fraction >= 0.99
            ? `Finalizing APK on GitHub Releases (${totalMB.toFixed(2)} MB)...`
            : `Uploading APK (${loadedMB.toFixed(2)} / ${totalMB.toFixed(2)} MB)...`;
        onProgress?.(pct, label, { step: 1, loadedMB, totalMB, speedMBps });
      }
    );
  } else {
    onProgress?.(65, 'Keeping existing verified APK...', { step: 1 });
  }

  let iconUrl = editingApp?.iconUrl || '';
  if (iconFile) {
    onProgress?.(73, 'Uploading app icon...', { step: 2 });
    iconUrl = await uploadFileWithXhr(
      `${WORKER_URL}/upload-asset`,
      iconFile,
      `${slug}-icon-${iconFile.name}`,
      idToken,
      ({ fraction }) => {
        onProgress?.(Math.round(73 + fraction * 4), 'Uploading app icon...', { step: 2 });
      }
    );
  }

  const shots = screenshotFiles || [];
  let screenshotUrls = shots.length > 0 ? [] : (editingApp?.screenshots || []);
  for (let i = 0; i < shots.length; i += 1) {
    const basePct = 77 + Math.round((i / Math.max(shots.length, 1)) * 11);
    onProgress?.(basePct, `Uploading screenshot ${i + 1} of ${shots.length}...`, { step: 2 });
    const shotUrl = await uploadFileWithXhr(
      `${WORKER_URL}/upload-asset`,
      shots[i],
      `${slug}-shot-${i}-${shots[i].name}`,
      idToken
    );
    screenshotUrls.push(shotUrl);
  }

  onProgress?.(90, 'Checking VirusTotal v3 security scan...', { step: 3 });
  let vtData = {
    vtStatus: 'scanning',
    vtStats: { malicious: 0, suspicious: 0, harmless: 0, undetected: 0, total: 0 },
    vtReportUrl: `https://www.virustotal.com/gui/file/${sha256}`
  };
  try {
    const vtRes = await fetch(`${WORKER_URL}/vt-check`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ sha256 })
    });
    if (vtRes.ok) {
      vtData = await vtRes.json();
    }
  } catch {
    // Non-blocking
  }

  onProgress?.(96, 'Saving submission to Tejank Verse...', { step: 3 });
  const newRef = push(ref(fbDb, 'submissions'));
  const subData = {
    slug,
    name: name.trim(),
    packageName: packageName.trim(),
    developerName: user.displayName || 'Developer',
    developerUid: user.uid,
    category,
    version: version.trim(),
    sizeMB,
    minAndroid: minAndroid || 'Android 8.0+',
    tagline: tagline.trim(),
    description: description.trim(),
    whatsNew: whatsNew.trim() || 'Initial release on Tejank Verse.',
    iconUrl,
    screenshots: screenshotUrls,
    youtubeUrl: youtubeUrl.trim(),
    downloadUrl: apkUrl,
    sha256,
    vtStatus: vtData.vtStatus || 'scanning',
    vtStats: vtData.vtStats || { malicious: 0, suspicious: 0, harmless: 0, undetected: 0, total: 0 },
    vtAnalysisId: '',
    vtReportUrl: vtData.vtReportUrl || `https://www.virustotal.com/gui/file/${sha256}`,
    isUpdate,
    targetAppId: isUpdate ? editingApp.id : '',
    status: 'pending',
    adminNote: '',
    submittedAt: new Date().toISOString()
  };

  await set(newRef, subData);
  onProgress?.(100, 'Submitted for Admin approval!', { step: 4 });
  return { id: newRef.key, ...subData };
}

export async function refreshVirusTotalReport(submission) {
  if (IS_DEMO_MODE) {
    const nextSubs = demoState.submissions.map((s) =>
      s.id === submission.id
        ? {
            ...s,
            vtStatus: 'clean',
            vtStats: { malicious: 0, suspicious: 0, harmless: 70, undetected: 2, total: 72 }
          }
        : s
    );
    saveDemoState({ ...demoState, submissions: nextSubs });
    return { vtStatus: 'clean' };
  }

  const idToken = await fbAuth.currentUser.getIdToken(true);
  const query = submission.vtAnalysisId
    ? `analysisId=${encodeURIComponent(submission.vtAnalysisId)}`
    : `sha256=${encodeURIComponent(submission.sha256)}`;
  const res = await fetch(`${WORKER_URL}/vt-report?${query}`, {
    headers: { Authorization: `Bearer ${idToken}` }
  });
  if (!res.ok) throw new Error('Unable to fetch VirusTotal report');
  const data = await res.json();
  await update(ref(fbDb, `submissions/${submission.id}`), {
    vtStatus: data.vtStatus,
    vtStats: data.vtStats,
    vtReportUrl: data.vtReportUrl || submission.vtReportUrl
  });
  return data;
}

export async function approveSubmission(submission) {
  const now = new Date().toISOString();
  const updateFields = {
    slug: submission.slug,
    name: submission.name,
    packageName: submission.packageName,
    developerName: submission.developerName,
    developerUid: submission.developerUid,
    category: submission.category,
    version: submission.version,
    sizeMB: submission.sizeMB,
    minAndroid: submission.minAndroid || 'Android 8.0+',
    tagline: submission.tagline,
    description: submission.description,
    whatsNew: submission.whatsNew,
    iconUrl: submission.iconUrl,
    screenshots: submission.screenshots || [],
    youtubeUrl: submission.youtubeUrl || '',
    downloadUrl: submission.downloadUrl,
    sha256: submission.sha256,
    vtStatus: submission.vtStatus || 'clean',
    vtStats: submission.vtStats || { malicious: 0, suspicious: 0, harmless: 0, undetected: 0, total: 0 },
    vtReportUrl: submission.vtReportUrl || '',
    updatedAt: now
  };

  const isUpdate = Boolean(submission.isUpdate && submission.targetAppId);
  const targetId = isUpdate ? submission.targetAppId : submission.slug;

  if (IS_DEMO_MODE) {
    const nextSubs = demoState.submissions.map((s) =>
      s.id === submission.id
        ? { ...s, status: 'approved', adminNote: isUpdate ? 'Update Approved & Live!' : 'Approved & Live!' }
        : s
    );
    const nextApps = isUpdate
      ? demoState.apps.map((a) => (a.id === targetId ? { ...a, ...updateFields } : a))
      : [
          {
            id: targetId,
            ...updateFields,
            downloads: 0,
            ratingAvg: 0,
            ratingCount: 0,
            featured: false,
            trending: false,
            createdAt: now
          },
          ...demoState.apps
        ];
    saveDemoState({ ...demoState, apps: nextApps, submissions: nextSubs });
    return { id: targetId, ...updateFields };
  }

  if (isUpdate) {
    await update(ref(fbDb, `apps/${targetId}`), updateFields);
  } else {
    await set(ref(fbDb, `apps/${targetId}`), {
      ...updateFields,
      downloads: 0,
      ratingAvg: 0,
      ratingCount: 0,
      featured: false,
      trending: false,
      createdAt: now
    });
  }
  await update(ref(fbDb, `submissions/${submission.id}`), {
    status: 'approved',
    adminNote: isUpdate ? 'Update Approved & Published' : 'Approved & Published'
  });
  return { id: targetId, ...updateFields };
}

export async function rejectSubmission(submissionId, reason) {
  if (IS_DEMO_MODE) {
    const nextSubs = demoState.submissions.map((s) =>
      s.id === submissionId
        ? { ...s, status: 'rejected', adminNote: reason || 'Did not meet store guidelines.' }
        : s
    );
    saveDemoState({ ...demoState, submissions: nextSubs });
    return;
  }
  await update(ref(fbDb, `submissions/${submissionId}`), {
    status: 'rejected',
    adminNote: reason || 'Did not meet store guidelines.'
  });
}

export async function deleteSubmission(submissionId) {
  if (IS_DEMO_MODE) {
    saveDemoState({
      ...demoState,
      submissions: demoState.submissions.filter((s) => s.id !== submissionId)
    });
    return;
  }
  await remove(ref(fbDb, `submissions/${submissionId}`));
}

export async function toggleAppFlag(appId, field, value) {
  if (IS_DEMO_MODE) {
    const nextApps = demoState.apps.map((a) =>
      a.id === appId ? { ...a, [field]: value } : a
    );
    saveDemoState({ ...demoState, apps: nextApps });
    return;
  }
  await update(ref(fbDb, `apps/${appId}`), { [field]: value });
}

export async function deleteLiveApp(appId) {
  if (IS_DEMO_MODE) {
    saveDemoState({
      ...demoState,
      apps: demoState.apps.filter((a) => a.id !== appId)
    });
    return;
  }
  await remove(ref(fbDb, `apps/${appId}`));
}

export async function saveSiteSettings(settings) {
  if (IS_DEMO_MODE) {
    saveDemoState({ ...demoState, settings: { ...demoState.settings, ...settings } });
    return;
  }
  await update(ref(fbDb, 'settings'), settings);
}
