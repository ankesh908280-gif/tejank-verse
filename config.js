// ============================================================================
// TEJANK VERSE — PRODUCTION CONFIGURATION
// Developer: ANKESH KUSHWAHA
// ============================================================================

export const STORE_INFO = {
  name: 'Tejank Verse',
  tagline: 'Fast, Virus-Scanned & Free Android APKs',
  developer: 'ANKESH KUSHWAHA',
  maxApkSizeMB: 100,
  maxApkBytes: 100 * 1024 * 1024,
  maxIconBytes: 2 * 1024 * 1024,
  maxScreenshotBytes: 5 * 1024 * 1024,
  maxScreenshots: 4
};

export const FIREBASE_CONFIG = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyD869PSkOiGm8pGcCDspMnypWhYTT_ajvA',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'tejank-verse.firebaseapp.com',
  databaseURL:
    import.meta.env.VITE_FIREBASE_DATABASE_URL ||
    'https://tejank-verse-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'tejank-verse',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'tejank-verse.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '237962729379',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID || '1:237962729379:web:221e92099bfc06659a2c16'
};

// Deployed Cloudflare Worker URL (handles GitHub Releases upload + VirusTotal v3 scan)
export const WORKER_URL =
  import.meta.env.VITE_WORKER_URL || 'https://tejank-verse-worker.ankesh2427.workers.dev';

// Primary Admin Email (also add your Firebase Auth UID under /admins/{uid}: true in RTDB)
export const ADMIN_EMAILS = [
  import.meta.env.VITE_ADMIN_EMAIL || 'Ankesh2427@gmail.com'
];

export const IS_DEMO_MODE =
  !FIREBASE_CONFIG.apiKey || FIREBASE_CONFIG.apiKey.startsWith('YOUR_');

export const CATEGORIES = [
  { id: 'study', name: 'Study & Education', icon: 'GraduationCap', color: '#6366f1' },
  { id: 'entertainment', name: 'Entertainment', icon: 'Clapperboard', color: '#ec4899' },
  { id: 'social', name: 'Social Media', icon: 'MessageCircle', color: '#0ea5e9' },
  { id: 'games', name: 'Games', icon: 'Gamepad2', color: '#f97316' },
  { id: 'ai', name: 'AI & Automation', icon: 'Sparkles', color: '#8b5cf6' },
  { id: 'tools', name: 'Tools & Utilities', icon: 'Wrench', color: '#14b8a6' },
  { id: 'productivity', name: 'Productivity', icon: 'CheckSquare', color: '#22c55e' },
  { id: 'media', name: 'Photo & Video', icon: 'Camera', color: '#f43f5e' },
  { id: 'music', name: 'Music & Audio', icon: 'Music', color: '#a855f7' },
  { id: 'customization', name: 'Customization', icon: 'Palette', color: '#eab308' },
  { id: 'finance', name: 'Finance & Business', icon: 'Wallet', color: '#10b981' },
  { id: 'developer', name: 'Developer Tools', icon: 'Code2', color: '#3b82f6' }
];
