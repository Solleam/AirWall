import { extractDominantAccent } from './color-extract.js';

export const ONLINE_WALLPAPER_CACHE_KEY = 'airwall_online_wallpaper_cache';

export const INTERVAL_MS_MAP = {
  tab: 0,
  '15m': 15 * 60 * 1000,
  '1h': 60 * 60 * 1000,
  '6h': 6 * 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  manual: Infinity
};

const SOURCE_ORIGINS = {
  bing: ['https://www.bing.com/*'],
  wallhaven: ['https://wallhaven.cc/*', 'https://w.wallhaven.cc/*']
};

const WALLHAVEN_STYLE_QUERIES = {
  nature: { q: 'nature', categories: '100' },
  minimal: { q: 'minimalism', categories: '100' },
  architecture: { q: 'architecture', categories: '100' },
  space: { q: 'space', categories: '100' },
  cyberpunk: { q: 'cyberpunk', categories: '100' },
  anime: { q: 'scenery', categories: '010' }
};

function queryOriginPerm(method, origins) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const done = (ok) => {
      if (settled) return;
      settled = true;
      const err = globalThis.chrome?.runtime?.lastError;
      if (err) reject(new Error(err.message || 'Permission request failed'));
      else resolve(Boolean(ok));
    };
    try {
      const maybe = method.call(chrome.permissions, { origins }, done);
      if (maybe && typeof maybe.then === 'function') {
        maybe.then(done, (e) => { if (!settled) { settled = true; reject(e); } });
      }
    } catch (e) {
      reject(e);
    }
  });
}

export async function ensureWallpaperHostPermission(source) {
  const origins = SOURCE_ORIGINS[source] || SOURCE_ORIGINS.bing;
  const api = globalThis.chrome?.permissions;
  if (!api?.request) return true;
  if (api.contains) {
    const has = await queryOriginPerm(api.contains, origins).catch(() => false);
    if (has) return true;
  }
  return queryOriginPerm(api.request, origins);
}

export async function readOnlineWallpaperCache() {
  try {
    if (globalThis.chrome?.storage?.local) {
      const res = await chrome.storage.local.get(ONLINE_WALLPAPER_CACHE_KEY);
      return res?.[ONLINE_WALLPAPER_CACHE_KEY] || null;
    }
    const raw = localStorage.getItem(ONLINE_WALLPAPER_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function writeOnlineWallpaperCache(cache) {
  try {
    if (globalThis.chrome?.storage?.local) {
      await chrome.storage.local.set({ [ONLINE_WALLPAPER_CACHE_KEY]: cache });
    } else {
      localStorage.setItem(ONLINE_WALLPAPER_CACHE_KEY, JSON.stringify(cache));
    }
  } catch {
    // Ignore storage quota issues cleanly.
  }
  return cache;
}

export function buildBingArchiveUrl(lang) {
  const mkt = lang === 'zh-CN' ? 'zh-CN' : 'en-US';
  return `https://www.bing.com/HPImageArchive.aspx?format=js&idx=0&n=8&mkt=${mkt}`;
}

export function buildWallhavenSearchUrl(style, customQuery, page = 1) {
  const base = 'https://wallhaven.cc/api/v1/search';
  const preset = WALLHAVEN_STYLE_QUERIES[style];
  const rawQuery = style === 'custom'
    ? String(customQuery || '').trim() || 'minimalism'
    : (preset?.q || 'nature');
  const categories = style === 'custom' ? '110' : (preset?.categories || '100');

  const params = new URLSearchParams({
    q: rawQuery,
    categories,
    purity: '100',
    sorting: 'toplist',
    topRange: '1y',
    atleast: '1920x1080',
    ratios: '16x9,16x10',
    page: String(page)
  });
  return `${base}?${params.toString()}`;
}

export function shouldRotateOnlineWallpaper(cache, settings, isBoot = false) {
  if (!settings?.onlineWallpaperEnabled) return false;
  if (!cache || !cache.dataUrl) return true;
  if (cache.source !== settings.onlineSource) return true;
  if (settings.onlineSource === 'wallhaven') {
    if (cache.style !== settings.onlineStyle) return true;
    if (settings.onlineStyle === 'custom' && (cache.customQuery || '') !== (settings.onlineCustomQuery || '')) {
      return true;
    }
  }
  if (settings.onlineInterval === 'tab') return isBoot;
  const intervalMs = INTERVAL_MS_MAP[settings.onlineInterval] ?? INTERVAL_MS_MAP['6h'];
  if (!Number.isFinite(intervalMs)) return false;
  return Date.now() - (Number(cache.fetchedAt) || 0) >= intervalMs;
}

async function fetchBingPool(lang) {
  const res = await fetch(buildBingArchiveUrl(lang));
  if (!res.ok) throw new Error(`Bing HTTP ${res.status}`);
  const data = await res.json();
  const images = Array.isArray(data?.images) ? data.images : [];
  return images
    .filter((img) => img?.url)
    .map((img) => ({
      imageUrl: img.url.startsWith('http') ? img.url : `https://www.bing.com${img.url}`,
      title: String(img.title || '').trim(),
      credit: String(img.copyright || '').trim()
    }));
}

async function fetchWallhavenPool(style, customQuery) {
  const res = await fetch(buildWallhavenSearchUrl(style, customQuery, 1));
  if (!res.ok) throw new Error(`Wallhaven HTTP ${res.status}`);
  const data = await res.json();
  const rows = Array.isArray(data?.data) ? data.data : [];
  return rows
    .filter((item) => item?.path)
    .map((item) => ({
      imageUrl: item.path,
      title: `${item.resolution || 'HD'} · Wallhaven`,
      credit: `wallhaven.cc · #${item.id}`
    }));
}

async function compressBlobToDataUrl(blob) {
  const bitmap = await createImageBitmap(blob);
  const maxWidth = 1920;
  const maxHeight = 1080;
  const ratio = Math.min(1, maxWidth / bitmap.width, maxHeight / bitmap.height);
  const width = Math.max(1, Math.round(bitmap.width * ratio));
  const height = Math.max(1, Math.round(bitmap.height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const webp = canvas.toDataURL('image/webp', 0.86);
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.86);
}

/**
 * Fetch next wallpaper from active pool (or refresh pool), compress client-side to WebP data URL,
 * compute dominant accent if needed, and store offline cache cleanly.
 */
export async function fetchAndCacheOnlineWallpaper(settings, lang, options = {}) {
  const existing = options.existingCache ?? (await readOnlineWallpaperCache());
  const source = settings.onlineSource === 'wallhaven' ? 'wallhaven' : 'bing';
  const style = settings.onlineStyle || 'nature';
  const customQuery = settings.onlineCustomQuery || '';

  const sameConfig =
    existing &&
    existing.source === source &&
    (source === 'bing' || (existing.style === style && (style !== 'custom' || (existing.customQuery || '') === customQuery)));

  const poolAge = Date.now() - (Number(existing?.poolFetchedAt) || 0);
  let pool = sameConfig && Array.isArray(existing?.pool) && existing.pool.length && poolAge < 12 * 60 * 60 * 1000
    ? existing.pool
    : null;
  let poolFetchedAt = existing?.poolFetchedAt || Date.now();
  let poolIndex = sameConfig && Number.isFinite(existing?.poolIndex) ? existing.poolIndex + 1 : 0;

  if (!pool || poolIndex >= pool.length) {
    pool = source === 'wallhaven'
      ? await fetchWallhavenPool(style, customQuery)
      : await fetchBingPool(lang);
    poolFetchedAt = Date.now();
    poolIndex = 0;
  }

  if (!pool.length) {
    throw new Error('No wallpapers returned from source');
  }

  const chosen = pool[poolIndex % pool.length];
  const imgRes = await fetch(chosen.imageUrl);
  if (!imgRes.ok) throw new Error(`Image HTTP ${imgRes.status}`);
  const blob = await imgRes.blob();
  const dataUrl = await compressBlobToDataUrl(blob);
  const accent = settings.autoAccent ? await extractDominantAccent(dataUrl) : null;

  const nextCache = {
    source,
    style,
    customQuery,
    imageUrl: chosen.imageUrl,
    title: chosen.title,
    credit: chosen.credit,
    dataUrl,
    accent,
    fetchedAt: Date.now(),
    poolFetchedAt,
    pool,
    poolIndex
  };
  await writeOnlineWallpaperCache(nextCache);
  return nextCache;
}
