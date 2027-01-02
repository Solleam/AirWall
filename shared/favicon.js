const FAVICON_CACHE_KEY = 'airwall_favicon_cache';
const CACHE_TTL_MS = 12 * 60 * 60 * 1000; // Revalidate every 12 hours for icon updates

let memoryCache = null;

if (globalThis.chrome?.storage?.onChanged) {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[FAVICON_CACHE_KEY]) {
      const next = changes[FAVICON_CACHE_KEY].newValue;
      memoryCache = next && typeof next === 'object' ? next : {};
    }
  });
}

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
  if (globalThis.chrome?.runtime?.id && typeof chrome.runtime.getURL === 'function') {
    const chromeFav = new URL(chrome.runtime.getURL('/_favicon/'));
    chromeFav.searchParams.set('pageUrl', pageUrl);
    chromeFav.searchParams.set('size', '64');
    candidates.push(chromeFav.toString());
  }

  // Public icon resolvers as final network fallbacks (skip localhost / raw IPs)
  if (isPublicHostname(hostname)) {
    candidates.push(`https://icons.duckduckgo.com/ip3/${encodeURIComponent(hostname)}.ico`);
    candidates.push(`https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=64`);
  }

  return candidates;
}

function probeImage(src, timeoutMs = 2800) {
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
  if (!candidates.length) return null;
  // Probe the first 4 direct origin paths in parallel to avoid up to ~18s sequential waits
  const fastBatch = candidates.slice(0, 4);
  try {
    return await Promise.any(
      fastBatch.map((src) =>
        probeImage(src).then((ok) => (ok ? src : Promise.reject(new Error('not ok'))))
      )
    );
  } catch {
    // Fall through to Chrome built-in favicon DB & public resolvers
  }
  for (const src of candidates.slice(4)) {
    // eslint-disable-next-line no-await-in-loop
    const ok = await probeImage(src);
    if (ok) return src;
  }
  return null;
}

/**
 * Resolves a fresh favicon for a shortcut card and updates the DOM element when ready.
 * Uses cached source immediately while revalidating stale entries in the background.
 */
export async function applyShortcutFavicon(pageUrl, imgEl, badgeEl, forceRefresh = false) {
  let origin;
  try {
    origin = new URL(pageUrl).origin;
  } catch {
    return;
  }

  const cache = await readCache();
  const cached = !forceRefresh ? cache[origin] : null;
  const now = Date.now();
  const isFresh = cached && typeof cached.src === 'string' && now - cached.ts < CACHE_TTL_MS;

  const setLoadedImage = (src) => {
    if (!imgEl.isConnected) return;
    imgEl.onload = () => {
      if (imgEl.naturalWidth >= 8 && imgEl.naturalHeight >= 8) {
        badgeEl.classList.add('has-favicon');
      }
    };
    imgEl.onerror = () => {
      badgeEl.classList.remove('has-favicon');
      imgEl.removeAttribute('src');
    };
    imgEl.src = src;
  };

  if (cached && typeof cached.src === 'string') {
    setLoadedImage(cached.src);
    if (isFresh) return;
  }

  const token = forceRefresh ? now : Math.floor(now / CACHE_TTL_MS);
  const candidates = buildFaviconCandidates(pageUrl, token);
  const resolved = await resolveFirstWorkingUrl(candidates);

  if (resolved) {
    const latest = await readCache();
    latest[origin] = { src: resolved, ts: Date.now() };
    await writeCache(latest);
    if (!cached || cached.src !== resolved || forceRefresh) {
      setLoadedImage(resolved);
    }
  }
}
