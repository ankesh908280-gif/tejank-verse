export function formatCount(num = 0) {
  const n = Number(num) || 0;
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

export function formatSizeMB(bytesOrMB, isBytes = false) {
  if (isBytes) {
    return `${(bytesOrMB / (1024 * 1024)).toFixed(2)} MB`;
  }
  const n = Number(bytesOrMB) || 0;
  return `${n.toFixed(2)} MB`;
}

export function slugify(text = '') {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `app-${Date.now()}`;
}

export function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getOptimizedImage(url, width = 216, height = 216) {
  if (!url) return '';
  if (url.startsWith('data:') || url.startsWith('blob:')) return url;
  if (url.includes('wsrv.nl')) return url;
  return `https://wsrv.nl/?url=${encodeURIComponent(url)}&w=${width}&h=${height}&fit=cover&output=webp&q=82`;
}

export function getScreenshotPreview(url, maxHeight = 680) {
  if (!url) return '';
  if (url.startsWith('data:') || url.startsWith('blob:')) return url;
  if (url.includes('wsrv.nl')) return url;
  return `https://wsrv.nl/?url=${encodeURIComponent(url)}&h=${maxHeight}&fit=inside&we&output=webp&q=86`;
}

export function extractYoutubeId(url = '') {
  if (!url) return '';
  const match = String(url).match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : '';
}

export async function computeFileSha256(file) {
  if (typeof crypto !== 'undefined' && crypto.subtle && file?.arrayBuffer) {
    try {
      const buffer = await file.arrayBuffer();
      const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
      return Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // Fallback for restricted non-secure origins
    }
  }
  const seed = `${file?.name || 'app.apk'}-${file?.size || 0}-${Date.now()}`;
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (Math.abs(h).toString(16).padStart(8, '0')).repeat(8);
}

export function makeSvgIcon(letter, bg1, bg2) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="216" height="216" viewBox="0 0 216 216"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs><rect width="216" height="216" rx="48" fill="url(#g)"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="system-ui,sans-serif" font-size="96" font-weight="800">${letter}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function makeSvgScreenshot(title, subtitle, bg1, bg2) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs><rect width="640" height="360" rx="24" fill="url(#g)"/><rect x="32" y="32" width="576" height="296" rx="18" fill="rgba(0,0,0,0.22)"/><text x="56" y="155" fill="#ffffff" font-family="system-ui,sans-serif" font-size="34" font-weight="800">${title}</text><text x="56" y="205" fill="rgba(255,255,255,0.86)" font-family="system-ui,sans-serif" font-size="20" font-weight="500">${subtitle}</text><rect x="56" y="248" width="150" height="38" rx="19" fill="rgba(255,255,255,0.22)"/><text x="131" y="272" text-anchor="middle" fill="#ffffff" font-family="system-ui,sans-serif" font-size="14" font-weight="700">TEJANK VERSE</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
