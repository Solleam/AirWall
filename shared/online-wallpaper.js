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
  wallhaven: ['https://wallhaven.cc/*', 'https://w.wallhaven.cc/*'],
  konachan: ['https://konachan.net/*'],
  picsum: ['https://picsum.photos/*', 'https://fastly.picsum.photos/*']
};

const WALLHAVEN_STYLE_QUERIES = {
  all: null,
  anime: { forceCategories: '010' },
  people: { forceCategories: '001' },
  nature: { q: 'nature' },
  minimal: { q: 'minimalism' },
  architecture: { q: 'architecture' },
  space: { q: 'space' },
  cyberpunk: { q: 'cyberpunk' }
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
  const origins = SOURCE_ORIGINS[source] || SOURCE_ORIGINS.wallhaven;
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

export function buildWallhavenSearchUrl(style, customQuery, page = 1, options = {}) {
  const base = 'https://wallhaven.cc/api/v1/search';
  const preset = WALLHAVEN_STYLE_QUERIES[style];
  const userCats = /^[01]{3}$/.test(String(options.categories || '')) && options.categories !== '000'
    ? String(options.categories)
    : '111';
  const userPurity = /^[01]{3}$/.test(String(options.purity || '')) && options.purity !== '000'
    ? String(options.purity)
    : '111';

  const categories = preset?.forceCategories || userCats;
  const params = new URLSearchParams({
    categories,
    purity: userPurity,
    sorting: style === 'all' ? 'toplist' : 'toplist',
    topRange: '1y',
    atleast: '1920x1080',
    page: String(page)
  });

  if (style === 'custom') {
    const q = String(customQuery || '').trim();
    if (q) params.set('q', q);
  } else if (preset?.q) {
    params.set('q', preset.q);
  }

  if (options.apiKey && String(options.apiKey).trim()) {
    params.set('apikey', String(options.apiKey).trim());
  }
  return `${base}?${params.toString()}`;
}

export function shouldRotateOnlineWallpaper(cache, settings, isBoot = false) {
  if (!settings?.onlineWallpaperEnabled) return false;
  if (!cache || !cache.dataUrl) return true;
  if (cache.source !== settings.onlineSource) return true;

  if (settings.onlineSource === 'wallhaven') {
    if (cache.style !== settings.onlineStyle) return true;
    if ((cache.categories || '111') !== (settings.onlineCategories || '111')) return true;
    if ((cache.purity || '111') !== (settings.onlinePurity || '111')) return true;
    if ((cache.apiKeyHash || '') !== (settings.onlineApiKey ? '1' : '')) return true;
    if (settings.onlineStyle === 'custom' && (cache.customQuery || '') !== (settings.onlineCustomQuery || '')) {
      return true;
    }
  } else if (settings.onlineSource === 'konachan') {
    if ((cache.purity || '111') !== (settings.onlinePurity || '111')) return true;
    if ((cache.customQuery || '') !== (settings.onlineCustomQuery || '')) return true;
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

async function fetchWallhavenPool(settings) {
  const url = buildWallhavenSearchUrl(settings.onlineStyle, settings.onlineCustomQuery, 1, {
    categories: settings.onlineCategories,
    purity: settings.onlinePurity,
    apiKey: settings.onlineApiKey
  });
  const res = await fetch(url);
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

async function fetchKonachanPool(settings) {
  const queryTags = String(settings.onlineCustomQuery || '')
    .trim()
    .replace(/\s+/g, '_');
  const tags = queryTags ? `${queryTags} order:random` : 'order:random';
  const res = await fetch(`https://konachan.net/post.json?limit=30&tags=${encodeURIComponent(tags)}`);
  if (!res.ok) throw new Error(`Konachan HTTP ${res.status}`);
  const posts = await res.json();
  const purity = settings.onlinePurity || '111';
  const allowS = purity[0] === '1';
  const allowQ = purity[1] === '1';
  const allowE = purity[2] === '1';

  const filtered = (Array.isArray(posts) ? posts : []).filter((p) => {
    const url = p?.jpeg_url || p?.file_url;
    if (!url) return false;
    if (p.rating === 's') return allowS;
    if (p.rating === 'q') return allowQ;
    if (p.rating === 'e') return allowE;
    return true;
  });

  const landscape = filtered.filter((p) => (p.width || 0) >= (p.height || 0));
  const finalList = landscape.length >= 4 ? landscape : filtered;
  return finalList.map((p) => ({
    imageUrl: p.jpeg_url || p.file_url,
    title: `${p.width || ''}×${p.height || ''} · Konachan`,
    credit: `konachan.net · #${p.id}`
  }));
}

async function fetchPicsumPool() {
  const page = Math.floor(Math.random() * 12) + 1;
  const res = await fetch(`https://picsum.photos/v2/list?page=${page}&limit=24`);
  if (!res.ok) throw new Error(`Picsum HTTP ${res.status}`);
  const rows = await res.json();
  return (Array.isArray(rows) ? rows : [])
    .filter((item) => item?.id !== undefined)
    .map((item) => ({
      imageUrl: `https://picsum.photos/id/${item.id}/1920/1080`,
      title: `${item.author || 'Photo'} · Picsum`,
      credit: `picsum.photos · #${item.id}`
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
 * compute dominant accent + hero center luminance, and store offline cache cleanly.
 */
export async function fetchAndCacheOnlineWallpaper(settings, lang, options = {}) {
  const existing = options.existingCache ?? (await readOnlineWallpaperCache());
  const source = ['bing', 'wallhaven', 'konachan', 'picsum'].includes(settings.onlineSource)
    ? settings.onlineSource
    : 'wallhaven';
  const style = settings.onlineStyle || 'all';
  const customQuery = settings.onlineCustomQuery || '';
  const categories = settings.onlineCategories || '111';
  const purity = settings.onlinePurity || '111';
  const apiKeyHash = settings.onlineApiKey ? '1' : '';

  const sameConfig =
    existing &&
    existing.source === source &&
    (source !== 'wallhaven' ||
      (existing.style === style &&
        (existing.categories || '111') === categories &&
        (existing.purity || '111') === purity &&
        (existing.apiKeyHash || '') === apiKeyHash &&
        (style !== 'custom' || (existing.customQuery || '') === customQuery))) &&
    (source !== 'konachan' ||
      ((existing.purity || '111') === purity && (existing.customQuery || '') === customQuery));

  const poolAge = Date.now() - (Number(existing?.poolFetchedAt) || 0);
  let pool = sameConfig && Array.isArray(existing?.pool) && existing.pool.length && poolAge < 12 * 60 * 60 * 1000
    ? existing.pool
    : null;
  let poolFetchedAt = existing?.poolFetchedAt || Date.now();
  let poolIndex = sameConfig && Number.isFinite(existing?.poolIndex) ? existing.poolIndex + 1 : 0;

  if (!pool || poolIndex >= pool.length) {
    if (source === 'wallhaven') pool = await fetchWallhavenPool(settings);
    else if (source === 'konachan') pool = await fetchKonachanPool(settings);
    else if (source === 'picsum') pool = await fetchPicsumPool();
    else pool = await fetchBingPool(lang);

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
  const accent = await extractDominantAccent(dataUrl);

  const nextCache = {
    source,
    style,
    categories,
    purity,
    apiKeyHash,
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
