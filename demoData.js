import { makeSvgIcon, makeSvgScreenshot } from '../utils/helpers';

export const DEMO_USERS = {
  admin: {
    uid: 'admin-ankesh',
    displayName: 'ANKESH KUSHWAHA',
    email: 'admin@tejankverse.app',
    role: 'admin'
  },
  developer: {
    uid: 'dev-rohan',
    displayName: 'Rohan Indie Dev',
    email: 'rohan.dev@example.com',
    role: 'developer'
  },
  user: {
    uid: 'user-aarav',
    displayName: 'Aarav Sharma',
    email: 'aarav@example.com',
    role: 'user'
  }
};

export const INITIAL_DEMO_APPS = [
  {
    id: 'tejank-focus-pro',
    slug: 'tejank-focus-pro',
    name: 'Focus Shield Pro',
    packageName: 'com.tejankverse.focusshield',
    developerName: 'ANKESH KUSHWAHA',
    developerUid: 'admin-ankesh',
    category: 'study',
    version: '2.4.1',
    sizeMB: 18.4,
    minAndroid: 'Android 8.0+',
    tagline: 'Deep study blocker, Pomodoro timer & exam tracker',
    description:
      'Focus Shield Pro helps students block distracting social media apps during study sessions, track daily exam goals, and maintain streak analytics without draining battery.',
    whatsNew:
      '• Faster app-blocking engine\n• Added Dark AMOLED study timer\n• Reduced APK size by 14%',
    iconUrl: makeSvgIcon('F', '#6366f1', '#4f46e5'),
    screenshots: [
      makeSvgScreenshot('Focus Shield Pro', 'Smart Study Blocker & Pomodoro', '#4f46e5', '#1e1b4b'),
      makeSvgScreenshot('Daily Streaks', 'Track 90-Day Exam Consistency', '#312e81', '#6366f1')
    ],
    youtubeUrl: '',
    downloadUrl: 'https://github.com/TejankVerse/releases/download/v2.4.1/focus-shield-pro.apk',
    sha256: 'a8f5f167f44f4964e6c998dee827110c4b21d9e0a1234567890abcdef1234567',
    vtStatus: 'clean',
    vtStats: { malicious: 0, suspicious: 0, harmless: 68, undetected: 4, total: 72 },
    vtReportUrl: 'https://www.virustotal.com/gui/file/a8f5f167f44f4964e6c998dee827110c4b21d9e0a1234567890abcdef1234567',
    downloads: 12480,
    ratingAvg: 4.9,
    ratingCount: 142,
    featured: true,
    trending: true,
    createdAt: '2026-12-10T10:00:00Z',
    updatedAt: '2026-12-20T14:30:00Z'
  },
  {
    id: 'omni-ai-pocket',
    slug: 'omni-ai-pocket',
    name: 'Omni AI Pocket',
    packageName: 'com.tejankverse.omniai',
    developerName: 'ANKESH KUSHWAHA',
    developerUid: 'admin-ankesh',
    category: 'ai',
    version: '3.1.0',
    sizeMB: 34.2,
    minAndroid: 'Android 9.0+',
    tagline: 'Lightweight AI voice assistant & instant note summarizer',
    description:
      'Run smart AI workflows right from your Android quick tile. Summarize long PDFs, draft emails, and organize daily tasks in seconds.',
    whatsNew:
      '• Upgraded voice recognition for Hindi & English\n• New offline quick-notes vault\n• UI smoothness improvements',
    iconUrl: makeSvgIcon('O', '#8b5cf6', '#ec4899'),
    screenshots: [
      makeSvgScreenshot('Omni AI Pocket', 'Instant Voice & Document AI', '#7c3aed', '#db2777'),
      makeSvgScreenshot('Quick Automations', 'One-Tap Mobile Workflows', '#4c1d95', '#8b5cf6')
    ],
    youtubeUrl: '',
    downloadUrl: 'https://github.com/TejankVerse/releases/download/v3.1.0/omni-ai-pocket.apk',
    sha256: 'b4c9a289323b21a01c3e940f150eb9b8c542587f1abfd8f0e1cc1ffc5e475514',
    vtStatus: 'clean',
    vtStats: { malicious: 0, suspicious: 0, harmless: 70, undetected: 2, total: 72 },
    vtReportUrl: 'https://www.virustotal.com/gui/file/b4c9a289323b21a01c3e940f150eb9b8c542587f1abfd8f0e1cc1ffc5e475514',
    downloads: 9320,
    ratingAvg: 4.8,
    ratingCount: 98,
    featured: true,
    trending: true,
    createdAt: '2026-12-14T08:00:00Z',
    updatedAt: '2026-12-21T09:15:00Z'
  },
  {
    id: 'neon-drift-x',
    slug: 'neon-drift-x',
    name: 'Neon Drift X',
    packageName: 'com.indieracer.neondrift',
    developerName: 'Rohan Indie Dev',
    developerUid: 'dev-rohan',
    category: 'games',
    version: '1.8.2',
    sizeMB: 76.5,
    minAndroid: 'Android 8.0+',
    tagline: '60 FPS offline cyberpunk arcade racing game',
    description:
      'Drift through futuristic neon highways with smooth 60 FPS controls, 18 customizable cars, and zero forced ads.',
    whatsNew:
      '• Added Tokyo Midnight track\n• Improved low-RAM device performance',
    iconUrl: makeSvgIcon('N', '#f97316', '#ef4444'),
    screenshots: [
      makeSvgScreenshot('Neon Drift X', '60 FPS Cyberpunk Street Racing', '#ea580c', '#7c2d12'),
      makeSvgScreenshot('Custom Garage', '18 Unlockable Drift Machines', '#dc2626', '#f97316')
    ],
    youtubeUrl: '',
    downloadUrl: 'https://github.com/TejankVerse/releases/download/v1.8.2/neon-drift-x.apk',
    sha256: 'c7e8b123901f4455a12bc908ef7766112233445566778899aabbccddeeff0011',
    vtStatus: 'clean',
    vtStats: { malicious: 0, suspicious: 0, harmless: 65, undetected: 5, total: 70 },
    vtReportUrl: 'https://www.virustotal.com/gui/file/c7e8b123901f4455a12bc908ef7766112233445566778899aabbccddeeff0011',
    downloads: 18940,
    ratingAvg: 4.7,
    ratingCount: 215,
    featured: true,
    trending: true,
    createdAt: '2026-12-08T12:00:00Z',
    updatedAt: '2026-12-19T18:00:00Z'
  },
  {
    id: 'vaultx-guard',
    slug: 'vaultx-guard',
    name: 'VaultX Locker',
    packageName: 'com.tejankverse.vaultx',
    developerName: 'ANKESH KUSHWAHA',
    developerUid: 'admin-ankesh',
    category: 'tools',
    version: '1.5.0',
    sizeMB: 12.1,
    minAndroid: 'Android 8.0+',
    tagline: 'AES-256 offline photo & document vault',
    description:
      'Keep private photos, PDFs, and notes encrypted locally on your device with biometric lock and zero cloud tracking.',
    whatsNew:
      '• Added decoy PIN mode\n• Faster gallery thumbnail rendering',
    iconUrl: makeSvgIcon('V', '#14b8a6', '#0f766e'),
    screenshots: [
      makeSvgScreenshot('VaultX Locker', 'Offline AES-256 Encryption', '#0d9488', '#134e4a')
    ],
    youtubeUrl: '',
    downloadUrl: 'https://github.com/TejankVerse/releases/download/v1.5.0/vaultx-locker.apk',
    sha256: 'd1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcde',
    vtStatus: 'clean',
    vtStats: { malicious: 0, suspicious: 0, harmless: 69, undetected: 3, total: 72 },
    vtReportUrl: 'https://www.virustotal.com/gui/file/d1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcde',
    downloads: 6410,
    ratingAvg: 4.8,
    ratingCount: 64,
    featured: false,
    trending: true,
    createdAt: '2026-12-12T10:00:00Z',
    updatedAt: '2026-12-18T11:00:00Z'
  },
  {
    id: 'beatsync-studio',
    slug: 'beatsync-studio',
    name: 'BeatSync Player',
    packageName: 'com.soundlabs.beatsync',
    developerName: 'Rohan Indie Dev',
    developerUid: 'dev-rohan',
    category: 'music',
    version: '2.0.3',
    sizeMB: 21.8,
    minAndroid: 'Android 8.0+',
    tagline: '10-band equalizer & synced lyrics offline player',
    description:
      'Enjoy lossless FLAC & MP3 playback with bass boost, sleep timer, and clean Material You dynamic theming.',
    whatsNew:
      '• Added LRC synced lyrics editor\n• Fixed Bluetooth headset resume bug',
    iconUrl: makeSvgIcon('B', '#a855f7', '#6366f1'),
    screenshots: [
      makeSvgScreenshot('BeatSync Player', '10-Band EQ & Synced Lyrics', '#9333ea', '#3b0764')
    ],
    youtubeUrl: '',
    downloadUrl: 'https://github.com/TejankVerse/releases/download/v2.0.3/beatsync-player.apk',
    sha256: 'e9876543210fedcba9876543210fedcba9876543210fedcba9876543210fedcb',
    vtStatus: 'clean',
    vtStats: { malicious: 0, suspicious: 0, harmless: 67, undetected: 4, total: 71 },
    vtReportUrl: 'https://www.virustotal.com/gui/file/e9876543210fedcba9876543210fedcba9876543210fedcba9876543210fedcb',
    downloads: 5280,
    ratingAvg: 4.6,
    ratingCount: 51,
    featured: false,
    trending: false,
    createdAt: '2026-12-15T10:00:00Z',
    updatedAt: '2026-12-20T16:40:00Z'
  },
  {
    id: 'codepad-mobile',
    slug: 'codepad-mobile',
    name: 'CodePad IDE',
    packageName: 'com.devcraft.codepad',
    developerName: 'Rohan Indie Dev',
    developerUid: 'dev-rohan',
    category: 'developer',
    version: '1.3.0',
    sizeMB: 29.5,
    minAndroid: 'Android 9.0+',
    tagline: 'Fast HTML, JS, Python & Git editor for Android',
    description:
      'Write, preview, and push web apps right from your phone with syntax highlighting, live preview server, and GitHub sync.',
    whatsNew:
      '• Added React JSX syntax support\n• Improved keyboard shortcut bar',
    iconUrl: makeSvgIcon('C', '#3b82f6', '#1d4ed8'),
    screenshots: [
      makeSvgScreenshot('CodePad IDE', 'Build Web Apps on Mobile', '#2563eb', '#1e3a8a')
    ],
    youtubeUrl: '',
    downloadUrl: 'https://github.com/TejankVerse/releases/download/v1.3.0/codepad-ide.apk',
    sha256: 'f11223344556677889900aabbccddeeff11223344556677889900aabbccddeef',
    vtStatus: 'clean',
    vtStats: { malicious: 0, suspicious: 0, harmless: 70, undetected: 2, total: 72 },
    vtReportUrl: 'https://www.virustotal.com/gui/file/f11223344556677889900aabbccddeeff11223344556677889900aabbccddeef',
    downloads: 7890,
    ratingAvg: 4.9,
    ratingCount: 83,
    featured: true,
    trending: false,
    createdAt: '2026-12-16T09:00:00Z',
    updatedAt: '2026-12-22T07:00:00Z'
  }
];

export const INITIAL_DEMO_SUBMISSIONS = [
  {
    id: 'sub-reel-cut',
    slug: 'reelcut-lite',
    name: 'ReelCut Lite',
    packageName: 'com.creatorapps.reelcut',
    developerName: 'Rohan Indie Dev',
    developerUid: 'dev-rohan',
    category: 'media',
    version: '1.0.2',
    sizeMB: 42.6,
    minAndroid: 'Android 9.0+',
    tagline: 'Zero-watermark 9:16 Reels & Shorts trimmer',
    description:
      'Fast vertical video trimmer with auto-beat markers, Hindi/English kinetic captions, and 1080p 60fps export.',
    whatsNew: 'Initial release on Tejank Verse!',
    iconUrl: makeSvgIcon('R', '#f43f5e', '#fb923c'),
    screenshots: [
      makeSvgScreenshot('ReelCut Lite', 'Fast 9:16 Reels Editor', '#e11d48', '#881337')
    ],
    youtubeUrl: '',
    downloadUrl: 'https://github.com/TejankVerse/releases/download/sub-v1.0.2/reelcut-lite.apk',
    sha256: '1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b',
    vtStatus: 'clean',
    vtStats: { malicious: 0, suspicious: 0, harmless: 66, undetected: 6, total: 72 },
    vtAnalysisId: 'demo-vt-reelcut-001',
    vtReportUrl: 'https://www.virustotal.com/gui/file/1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b',
    status: 'pending',
    adminNote: '',
    submittedAt: '2026-12-22T18:20:00Z'
  }
];

export const INITIAL_DEMO_REVIEWS = {
  'tejank-focus-pro': {
    'user-aarav': {
      uid: 'user-aarav',
      userName: 'Aarav Sharma',
      rating: 5,
      comment: 'Best study blocker app! Super lightweight and VirusTotal verified.',
      createdAt: '2026-12-21T10:15:00Z'
    }
  },
  'omni-ai-pocket': {
    'user-aarav': {
      uid: 'user-aarav',
      userName: 'Aarav Sharma',
      rating: 5,
      comment: 'Works smoothly even on 4GB RAM phones. Love the dark UI!',
      createdAt: '2026-12-22T06:00:00Z'
    }
  }
};

export const INITIAL_DEMO_DAILY = {
  'tejank-focus-pro': {
    '2026-12-17': 142,
    '2026-12-18': 198,
    '2026-12-19': 234,
    '2026-12-20': 310,
    '2026-12-21': 285,
    '2026-12-22': 362,
    '2026-12-23': 415
  },
  'neon-drift-x': {
    '2026-12-17': 220,
    '2026-12-18': 260,
    '2026-12-19': 312,
    '2026-12-20': 295,
    '2026-12-21': 340,
    '2026-12-22': 390,
    '2026-12-23': 428
  }
};

export const INITIAL_DEMO_SETTINGS = {
  broadcast: 'Welcome to Tejank Verse! Every APK is scanned with VirusTotal & verified by Admin before publishing.',
  siteTagline: 'Fast, Virus-Scanned & Free Android APKs'
};
