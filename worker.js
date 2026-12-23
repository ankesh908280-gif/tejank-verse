// ============================================================================
// TEJANK VERSE — CLOUDFLARE WORKER (GitHub Releases + VirusTotal v3 + Auth)
// Developer: ANKESH KUSHWAHA
// ============================================================================
// Required Cloudflare Worker Secrets (set via Cloudflare Dashboard -> Settings -> Variables):
//   GITHUB_TOKEN     : GitHub Personal Access Token (Fine-grained: Contents Read/Write on storage repo)
//   GITHUB_REPO      : e.g. "yourusername/tejank-verse-storage"
//   VT_API_KEY       : Free VirusTotal API v3 key (virustotal.com)
//   FIREBASE_API_KEY : Your Firebase Web API Key (for verifying developer ID tokens)
//   ALLOWED_ORIGIN   : Optional, e.g. "https://tejank-verse.pages.dev" (defaults to "*")

const MAX_APK_BYTES = 100 * 1024 * 1024; // 100 MB
const VT_DIRECT_LIMIT = 32 * 1024 * 1024; // 32 MB direct VT endpoint limit

function corsHeaders(env) {
  return {
    'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  };
}

function jsonResponse(data, status, env) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders(env) }
  });
}

async function verifyFirebaseToken(request, env) {
  const authHeader = request.headers.get('Authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) throw new Error('Missing Firebase Authorization token');

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${env.FIREBASE_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: token })
    }
  );
  if (!res.ok) throw new Error('Invalid or expired Firebase session');
  const data = await res.json();
  if (!data.users || !data.users[0]) throw new Error('User not found');
  return data.users[0];
}

async function getOrCreateRelease(tag, env) {
  const ghHeaders = {
    Authorization: `Bearer ${env.GITHUB_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Tejank-Verse-Worker'
  };

  const existing = await fetch(
    `https://api.github.com/repos/${env.GITHUB_REPO}/releases/tags/${encodeURIComponent(tag)}`,
    { headers: ghHeaders }
  );
  if (existing.ok) return existing.json();

  const created = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/releases`, {
    method: 'POST',
    headers: { ...ghHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      tag_name: tag,
      name: `Tejank Verse Release ${tag}`,
      body: 'Automated APK & asset storage for Tejank Verse',
      draft: false,
      prerelease: false
    })
  });
  if (!created.ok) {
    throw new Error(`GitHub release creation failed: ${await created.text()}`);
  }
  return created.json();
}

async function uploadToGithubRelease(uploadUrlTemplate, fileName, fileBuffer, contentType, env) {
  const cleanUrl = uploadUrlTemplate.replace(/\{[^}]+\}$/, '');
  const safeName = `${Date.now()}-${fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const res = await fetch(`${cleanUrl}?name=${encodeURIComponent(safeName)}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': contentType || 'application/octet-stream',
      'User-Agent': 'Tejank-Verse-Worker'
    },
    body: fileBuffer
  });
  if (!res.ok) {
    throw new Error(`GitHub asset upload failed: ${await res.text()}`);
  }
  const json = await res.json();
  return json.browser_download_url;
}

function summarizeVtStats(stats = {}) {
  const malicious = Number(stats.malicious || 0);
  const suspicious = Number(stats.suspicious || 0);
  const harmless = Number(stats.harmless || 0);
  const undetected = Number(stats.undetected || 0);
  const total = malicious + suspicious + harmless + undetected;
  const vtStatus =
    total === 0 ? 'scanning' : malicious > 0 || suspicious > 2 ? 'flagged' : 'clean';
  return {
    vtStatus,
    vtStats: { malicious, suspicious, harmless, undetected, total }
  };
}

async function scanWithVirusTotal(apkFile, apkBuffer, sha256, env) {
  if (!env.VT_API_KEY) {
    return {
      vtStatus: 'scanning',
      vtStats: { malicious: 0, suspicious: 0, harmless: 0, undetected: 0, total: 0 },
      vtAnalysisId: '',
      vtReportUrl: `https://www.virustotal.com/gui/file/${sha256}`
    };
  }

  const vtHeaders = { 'x-apikey': env.VT_API_KEY };

  // 1. Check if hash already exists in VirusTotal (instant, saves quota)
  if (sha256) {
    const hashRes = await fetch(`https://www.virustotal.com/api/v3/files/${sha256}`, {
      headers: vtHeaders
    });
    if (hashRes.ok) {
      const hashJson = await hashRes.json();
      const stats = hashJson?.data?.attributes?.last_analysis_stats;
      if (stats) {
        return {
          ...summarizeVtStats(stats),
          vtAnalysisId: '',
          vtReportUrl: `https://www.virustotal.com/gui/file/${sha256}`
        };
      }
    }
  }

  // 2. Upload APK for fresh scan (supports both <=32 MB and 32-100 MB large APKs)
  let uploadEndpoint = 'https://www.virustotal.com/api/v3/files';
  if (apkBuffer.byteLength > VT_DIRECT_LIMIT) {
    const urlRes = await fetch('https://www.virustotal.com/api/v3/files/upload_url', {
      headers: vtHeaders
    });
    if (urlRes.ok) {
      const urlJson = await urlRes.json();
      if (urlJson?.data) uploadEndpoint = urlJson.data;
    }
  }

  const vtForm = new FormData();
  vtForm.append('file', new Blob([apkBuffer], { type: 'application/vnd.android.package-archive' }), apkFile.name);

  const scanRes = await fetch(uploadEndpoint, {
    method: 'POST',
    headers: vtHeaders,
    body: vtForm
  });

  if (!scanRes.ok) {
    return {
      vtStatus: 'scanning',
      vtStats: { malicious: 0, suspicious: 0, harmless: 0, undetected: 0, total: 0 },
      vtAnalysisId: '',
      vtReportUrl: `https://www.virustotal.com/gui/file/${sha256}`
    };
  }

  const scanJson = await scanRes.json();
  return {
    vtStatus: 'scanning',
    vtStats: { malicious: 0, suspicious: 0, harmless: 0, undetected: 0, total: 0 },
    vtAnalysisId: scanJson?.data?.id || '',
    vtReportUrl: `https://www.virustotal.com/gui/file/${sha256}`
  };
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(env) });
    }

    const url = new URL(request.url);

    try {
      if (url.pathname === '/health') {
        return jsonResponse({ ok: true, service: 'Tejank Verse Worker' }, 200, env);
      }

      if (url.pathname === '/upload-app' && request.method === 'POST') {
        await verifyFirebaseToken(request, env);
        const form = await request.formData();
        const apk = form.get('apk');
        const icon = form.get('icon');
        const slug = String(form.get('slug') || `app-${Date.now()}`);
        const sha256 = String(form.get('sha256') || '');

        if (!apk || typeof apk === 'string') {
          return jsonResponse({ error: 'APK file is required' }, 400, env);
        }
        if (apk.size > MAX_APK_BYTES) {
          return jsonResponse({ error: 'APK exceeds 100 MB limit' }, 413, env);
        }

        const apkBuffer = await apk.arrayBuffer();
        const monthTag = `store-${new Date().toISOString().slice(0, 7)}`;
        const release = await getOrCreateRelease(monthTag, env);

        const apkUrl = await uploadToGithubRelease(
          release.upload_url,
          `${slug}.apk`,
          apkBuffer,
          'application/vnd.android.package-archive',
          env
        );

        let iconUrl = '';
        if (icon && typeof icon !== 'string') {
          iconUrl = await uploadToGithubRelease(
            release.upload_url,
            `${slug}-icon-${icon.name}`,
            await icon.arrayBuffer(),
            icon.type,
            env
          );
        }

        const screenshotUrls = [];
        for (let i = 0; i < 4; i += 1) {
          const shot = form.get(`screenshot_${i}`);
          if (shot && typeof shot !== 'string') {
            const shotUrl = await uploadToGithubRelease(
              release.upload_url,
              `${slug}-shot-${i}-${shot.name}`,
              await shot.arrayBuffer(),
              shot.type,
              env
            );
            screenshotUrls.push(shotUrl);
          }
        }

        const vtResult = await scanWithVirusTotal(apk, apkBuffer, sha256, env);

        return jsonResponse(
          {
            apkUrl,
            iconUrl,
            screenshotUrls,
            sha256,
            ...vtResult
          },
          200,
          env
        );
      }

      if (url.pathname === '/vt-report' && request.method === 'GET') {
        await verifyFirebaseToken(request, env);
        const analysisId = url.searchParams.get('analysisId');
        const sha256 = url.searchParams.get('sha256');
        const vtHeaders = { 'x-apikey': env.VT_API_KEY };

        if (analysisId) {
          const res = await fetch(`https://www.virustotal.com/api/v3/analyses/${encodeURIComponent(analysisId)}`, {
            headers: vtHeaders
          });
          if (res.ok) {
            const json = await res.json();
            const status = json?.data?.attributes?.status;
            const stats = json?.data?.attributes?.stats;
            if (status === 'completed' && stats) {
              return jsonResponse(
                {
                  ...summarizeVtStats(stats),
                  vtReportUrl: sha256 ? `https://www.virustotal.com/gui/file/${sha256}` : ''
                },
                200,
                env
              );
            }
            return jsonResponse({ vtStatus: 'scanning', vtStats: stats || {} }, 200, env);
          }
        }

        if (sha256) {
          const res = await fetch(`https://www.virustotal.com/api/v3/files/${encodeURIComponent(sha256)}`, {
            headers: vtHeaders
          });
          if (res.ok) {
            const json = await res.json();
            const stats = json?.data?.attributes?.last_analysis_stats;
            return jsonResponse(
              {
                ...summarizeVtStats(stats),
                vtReportUrl: `https://www.virustotal.com/gui/file/${sha256}`
              },
              200,
              env
            );
          }
        }

        return jsonResponse({ vtStatus: 'scanning', vtStats: {} }, 200, env);
      }

      return jsonResponse({ error: 'Not Found' }, 404, env);
    } catch (err) {
      return jsonResponse({ error: err.message || 'Internal Server Error' }, 500, env);
    }
  }
};
