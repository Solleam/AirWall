const FAVICON_CACHE_KEY = 'airwall_favicon_cache';
const CACHE_TTL_MS = 12 * 60 * 60 * 1000; // Revalidate every 12 hours for icon updates
const SAMPLE_SIZE = 24;
const COLOR_VERSION = 2;

let memoryCache = null;

async function readCache() {
  if (memoryCache) return memoryCache;
  try {
    if (globalThis.chrome?.storage?.local) {
      const res = await chrome.storage.local.get(FAVICON_CACHE_KEY);
      memoryCache = res[FAVICON_CACHE_KEY] && typeof res[FAVICON_CACHE_KEY] === 'object'
        ? res[FAVICON_CACHE_KEY]
        : {};
    } else {
      const raw = localStorage.getItem(FAVICON_CACHE_KEY);
      memoryCache = raw ? JSON.parse(raw) : {};
    }
  } catch {
    memoryCache = {};
  }
  return memoryCache;
}

async function writeCache(cache) {
  memoryCache = cache;
  try {
    if (globalThis.chrome?.storage?.local) {
      await chrome.storage.local.set({ [FAVICON_CACHE_KEY]: cache });
    } else {
      localStorage.setItem(FAVICON_CACHE_KEY, JSON.stringify(cache));
    }
  } catch {
    // Ignore storage write errors.
  }
}

export async function clearFaviconCache() {
  await writeCache({});
}

function withCacheBuster(url, token) {
  try {
    const parsed = new URL(url);
    parsed.searchParams.set('_aw_v', String(token));
    return parsed.href;
  } catch {
    return url;
  }
}

function isPublicHostname(hostname) {
  if (!hostname || hostname === 'localhost' || !hostname.includes('.')) return false;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) || hostname.includes(':')) return false;
  return true;
}

function isSameOriginUrl(url) {
  try {
    return new URL(url, globalThis.location?.href).origin === globalThis.location?.origin;
  } catch {
    return false;
  }
}

function getChromeFaviconUrl(pageUrl) {
  if (globalThis.chrome?.runtime?.id && typeof chrome.runtime.getURL === 'function') {
    const chromeFav = new URL(chrome.runtime.getURL('/_favicon/'));
    chromeFav.searchParams.set('pageUrl', pageUrl);
    chromeFav.searchParams.set('size', '64');
    return chromeFav.toString();
  }
  return null;
}

export function computeDominantColorFromImage(imgEl) {
  const width = imgEl?.naturalWidth || imgEl?.width || 0;
  const height = imgEl?.naturalHeight || imgEl?.height || 0;
  if (width < 4 || height < 4) return null;

  const canvas = document.createElement('canvas');
  canvas.width = SAMPLE_SIZE;
  canvas.height = SAMPLE_SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.clearRect(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
  ctx.drawImage(imgEl, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);

  let data;
  try {
    data = ctx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data;
  } catch {
    // Tainted cross-origin canvas
    return null;
  }

  const buckets = new Map();
  let chromaticCount = 0;

  for (let y = 0; y < SAMPLE_SIZE; y++) {
    const isCenter = y >= 2 && y <= SAMPLE_SIZE - 3;
    for (let x = 0; x < SAMPLE_SIZE; x++) {
      const idx = (y * SAMPLE_SIZE + x) * 4;
      const a = data[idx + 3];
      if (a < 96) continue;

      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const chroma = max - min;
      const lightness = (max + min) / 510;

      if (chroma >= 26) chromaticCount++;

      // De-emphasize near-white backdrop & pure black edges while prioritizing brand chroma
      let weight = a / 255;
      if (chroma >= 26) {
        weight *= 1 + (chroma / 255) * 4.5;
      } else if (lightness > 0.88) {
        weight *= 0.08;
      } else if (lightness < 0.14) {
        weight *= 0.65;
      } else {
        weight *= 0.45;
      }

      if (isCenter && x >= 2 && x <= SAMPLE_SIZE - 3) {
        weight *= 1.25;
      }

      const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
      let entry = buckets.get(key);
      if (!entry) {
        entry = { rSum: 0, gSum: 0, bSum: 0, wSum: 0, chromaSum: 0 };
        buckets.set(key, entry);
      }
      entry.rSum += r * weight;
      entry.gSum += g * weight;
      entry.bSum += b * weight;
      entry.wSum += weight;
      entry.chromaSum += chroma * weight;
    }
  }

  if (buckets.size === 0) return null;

  // Pick dominant cluster; prefer chromatic clusters when the icon has color
  let best = null;
  let bestScore = -1;
  for (const entry of buckets.values()) {
    const avgChroma = entry.chromaSum / entry.wSum;
    const score =
      chromaticCount >= 6 && avgChroma < 18
        ? entry.wSum * 0.25
        : entry.wSum * (1 + avgChroma / 140);
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }
  if (!best) return null;

  const baseR = best.rSum / best.wSum;
  const baseG = best.gSum / best.wSum;
  const baseB = best.bSum / best.wSum;

  // Synthesize neighboring shades around the dominant cluster into a cohesive tone
  let mixR = 0;
  let mixG = 0;
  let mixB = 0;
  let mixW = 0;
  const maxDistSq = 42 * 42;

  for (const entry of buckets.values()) {
    const er = entry.rSum / entry.wSum;
    const eg = entry.gSum / entry.wSum;
    const eb = entry.bSum / entry.wSum;
    const distSq = (er - baseR) ** 2 + (eg - baseG) ** 2 + (eb - baseB) ** 2;
    if (distSq <= maxDistSq) {
      mixR += entry.rSum;
      mixG += entry.gSum;
      mixB += entry.bSum;
      mixW += entry.wSum;
    }
  }

  let outR = Math.round((mixW > 0 ? mixR / mixW : baseR));
  let outG = Math.round((mixW > 0 ? mixG / mixW : baseG));
  let outB = Math.round((mixW > 0 ? mixB / mixW : baseB));

  // Keep monochrome black/white icons tasteful instead of heavy mud or flat grey
  const outMax = Math.max(outR, outG, outB);
  const outMin = Math.min(outR, outG, outB);
  if (outMax < 42) {
    outR = 71;
    outG = 85;
    outB = 105;
  } else if (outMin > 234) {
    outR = 148;
    outG = 163;
    outB = 184;
  }

  return `rgb(${outR}, ${outG}, ${outB})`;
}

async function fetchIconViaServiceWorker(src) {
  if (!globalThis.chrome?.runtime?.id || typeof chrome.runtime.sendMessage !== 'function') {
    return null;
  }
  try {
    const res = await chrome.runtime.sendMessage({ type: 'AIRWALL_FETCH_ICON', url: src });
    if (!res?.ok || typeof res.dataUrl !== 'string') return null;
    const img = await loadImageForCanvas(res.dataUrl, false, 2500);
    return img ? computeDominantColorFromImage(img) : null;
  } catch {
    return null;
  }
}

async function fetchImageForCanvas(src, timeoutMs = 3500) {
  if (src.startsWith('http://') || src.startsWith('https://')) {
    const swColor = await fetchIconViaServiceWorker(src);
    if (swColor) return swColor;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let objectUrl = '';
  try {
    const res = await fetch(src, { credentials: 'omit', cache: 'no-cache', signal: controller.signal });
    if (!res.ok) return null;
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (contentType.includes('text/html')) return null;
    let blob = await res.blob();
    if (!blob || blob.size === 0) return null;
    const lowerUrl = src.toLowerCase();
    if ((!blob.type || blob.type === 'application/octet-stream' || blob.type === 'text/plain') && lowerUrl.includes('.svg')) {
      blob = new Blob([blob], { type: 'image/svg+xml' });
    } else if ((!blob.type || blob.type === 'application/octet-stream') && lowerUrl.includes('.ico')) {
      blob = new Blob([blob], { type: 'image/x-icon' });
    }
    objectUrl = URL.createObjectURL(blob);
    const img = await loadImageForCanvas(objectUrl, false, timeoutMs);
    if (!img) return null;
    return computeDominantColorFromImage(img);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

function loadImageForCanvas(src, useCors, timeoutMs = 2800) {
  return new Promise((resolve) => {
    const img = new Image();
    let done = false;
    const finish = (result) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
      resolve(result);
    };
    const timer = setTimeout(() => finish(null), timeoutMs);
    if (useCors) {
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';
    }
    img.onload = () => finish(img.naturalWidth >= 8 && img.naturalHeight >= 8 ? img : null);
    img.onerror = () => finish(null);
    img.src = src;
  });
}

async function resolveIconColor(pageUrl, src, loadedImgEl) {
  // 1. Direct read if loaded image is already same-origin
  if (loadedImgEl?.complete && loadedImgEl.naturalWidth >= 8 && isSameOriginUrl(loadedImgEl.currentSrc || src)) {
    const color = computeDominantColorFromImage(loadedImgEl);
    if (color) return color;
  }

  // 2. Fetch raw image bytes as same-origin Blob (works with extension host_permissions or CORS)
  if (src) {
    const fetchedColor = await fetchImageForCanvas(src);
    if (fetchedColor) return fetchedColor;

    const sameOrigin = isSameOriginUrl(src);
    const corsImg = await loadImageForCanvas(src, !sameOrigin);
    if (corsImg) {
      const color = computeDominantColorFromImage(corsImg);
      if (color) return color;
    }
  }

  // 3. Fallback to Chrome's same-origin extension favicon database (try exact URL & root slash)
  const chromeFavCandidates = new Set();
  const exactFav = getChromeFaviconUrl(pageUrl);
  if (exactFav) chromeFavCandidates.add(exactFav);
  try {
    const rootWithSlash = `${new URL(pageUrl).origin}/`;
    const rootFav = getChromeFaviconUrl(rootWithSlash);
    if (rootFav) chromeFavCandidates.add(rootFav);
  } catch {
    // Ignore malformed URLs.
  }

  for (const chromeFavUrl of chromeFavCandidates) {
    if (chromeFavUrl === src) continue;
    // eslint-disable-next-line no-await-in-loop
    const chromeImg = await loadImageForCanvas(chromeFavUrl, false);
    if (chromeImg) {
      const color = computeDominantColorFromImage(chromeImg);
      if (color) return color;
    }
  }

  // 4. Final fallback via public icon resolvers (requires host_permissions when cross-origin)
  try {
    const hostname = new URL(pageUrl).hostname;
    if (isPublicHostname(hostname)) {
      const fallbackUrls = [
        `https://icons.duckduckgo.com/ip3/${encodeURIComponent(hostname)}.ico`,
        `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=64`
      ];
      for (const fallbackUrl of fallbackUrls) {
        if (fallbackUrl === src) continue;
        // eslint-disable-next-line no-await-in-loop
        const fallbackColor = await fetchImageForCanvas(fallbackUrl, 2500);
        if (fallbackColor) return fallbackColor;
      }
    }
  } catch {
    // Ignore malformed URLs.
  }

  return null;
}

export function buildFaviconCandidates(pageUrl, cacheToken = '') {
  let parsed;
  try {
    parsed = new URL(pageUrl);
  } catch {
    return [];
  }

  const origin = parsed.origin;
  const hostname = parsed.hostname;
  const directPaths = ['/favicon.ico', '/favicon.png', '/favicon.svg', '/apple-touch-icon.png'];
  const candidates = directPaths.map((p) => {
    const base = `${origin}${p}`;
    return cacheToken ? withCacheBuster(base, cacheToken) : base;
  });

  // Chrome built-in favicon database (for sites using custom <link rel="icon"> URLs)
  const chromeFav = getChromeFaviconUrl(pageUrl);
  if (chromeFav) {
    candidates.push(chromeFav);
  }

  // Public icon resolvers as final network fallbacks (skip localhost / raw IPs)
  if (isPublicHostname(hostname)) {
    candidates.push(`https://icons.duckduckgo.com/ip3/${encodeURIComponent(hostname)}.ico`);
    candidates.push(`https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=64`);
  }

  return candidates;
}

function probeImage(src, timeoutMs = 4500) {
  return new Promise((resolve) => {
    const img = new Image();
    let done = false;
    const finish = (ok) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      // Reject 1x1 tracking pixels; accept valid favicons
      finish(img.naturalWidth >= 8 && img.naturalHeight >= 8);
    };
    img.onerror = () => finish(false);
    img.src = src;
  });
}

async function resolveFirstWorkingUrl(candidates) {
  for (const src of candidates) {
    // eslint-disable-next-line no-await-in-loop
    const ok = await probeImage(src);
    if (ok) return src;
  }
  return null;
}

/**
 * Resolves a fresh favicon for a shortcut card, extracts a dominant tint color,
 * and updates the DOM element when ready. Uses cached values immediately while
 * revalidating stale entries or missing tints in the background.
 */
export async function applyShortcutFavicon(pageUrl, imgEl, badgeEl, forceRefresh = false) {
  let origin;
  try {
    origin = new URL(pageUrl).origin;
  } catch {
    return;
  }

  const applyCardTint = (color) => {
    const cardEl = badgeEl?.closest?.('.shortcut-card') || null;
    if (!cardEl || !cardEl.isConnected) return;
    if (color) {
      cardEl.style.setProperty('--aw-card-tint', color);
      cardEl.classList.add('has-icon-tint');
    } else {
      cardEl.style.removeProperty('--aw-card-tint');
      cardEl.classList.remove('has-icon-tint');
    }
  };

  if (forceRefresh) {
    applyCardTint(null);
  }

  const cache = await readCache();
  const cached = !forceRefresh ? cache[origin] : null;
  const now = Date.now();
  const isFresh = cached && typeof cached.src === 'string' && now - cached.ts < CACHE_TTL_MS;
  const hasCurrentColor = Boolean(cached && typeof cached.color === 'string' && cached.v === COLOR_VERSION);

  if (hasCurrentColor) {
    applyCardTint(cached.color);
  }

  const setLoadedImage = (src, knownColor = null) =>
    new Promise((resolve) => {
      if (!imgEl.isConnected) {
        resolve(false);
        return;
      }
      imgEl.onload = async () => {
        const valid = imgEl.naturalWidth >= 8 && imgEl.naturalHeight >= 8;
        if (valid) {
          badgeEl.classList.add('has-favicon');
          if (knownColor) {
            applyCardTint(knownColor);
          } else {
            const color = await resolveIconColor(pageUrl, src, imgEl);
            if (color) {
              applyCardTint(color);
              const latest = await readCache();
              if (latest[origin] && latest[origin].src === src) {
                latest[origin] = { ...latest[origin], color, v: COLOR_VERSION };
                await writeCache(latest);
              }
            }
          }
        }
        resolve(valid);
      };
      imgEl.onerror = () => {
        badgeEl.classList.remove('has-favicon');
        imgEl.removeAttribute('src');
        applyCardTint(null);
        resolve(false);
      };
      imgEl.src = src;
    });

  if (cached && typeof cached.src === 'string') {
    await setLoadedImage(cached.src, hasCurrentColor ? cached.color : null);
    if (isFresh && hasCurrentColor) return;
    if (isFresh && !hasCurrentColor) {
      const upgradedColor = await resolveIconColor(pageUrl, cached.src, imgEl);
      if (upgradedColor) {
        applyCardTint(upgradedColor);
        const latest = await readCache();
        latest[origin] = { ...cached, color: upgradedColor, v: COLOR_VERSION };
        await writeCache(latest);
      }
      return;
    }
  }

  const token = forceRefresh ? now : Math.floor(now / CACHE_TTL_MS);
  const candidates = buildFaviconCandidates(pageUrl, token);
  const resolved = await resolveFirstWorkingUrl(candidates);

  if (resolved) {
    const color = await resolveIconColor(pageUrl, resolved, null);
    const latest = await readCache();
    latest[origin] = { src: resolved, color: color || null, v: COLOR_VERSION, ts: Date.now() };
    await writeCache(latest);
    if (!cached || cached.src !== resolved || forceRefresh) {
      await setLoadedImage(resolved, color || null);
    } else if (color) {
      applyCardTint(color);
    }
  }
}
