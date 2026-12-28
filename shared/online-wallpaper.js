import { extractDominantAccent } from './color-extract.js';
import { ONLINE_WALLPAPER_SOURCES } from './presets.js';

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
  '360': ['http://wallpaper.apc.360.cn/*', 'http://*.qhimg.com/*', 'https://*.qhimg.com/*'],
  yandere: ['https://yande.re/*', 'https://files.yande.re/*'],
  konachan: ['https://konachan.net/*'],
  wikimedia: ['https://commons.wikimedia.org/*', 'https://upload.wikimedia.org/*', 'https://thumb.wikimedia.org/*'],
  picsum: ['https://picsum.photos/*', 'https://fastly.picsum.photos/*'],
  unsplash: ['https://api.unsplash.com/*', 'https://images.unsplash.com/*'],
  pexels: ['https://api.pexels.com/*', 'https://images.pexels.com/*'],
  pixabay: ['https://pixabay.com/*', 'https://cdn.pixabay.com/*']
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

const QH360_STYLE_CIDS = {
  all: '36', // 4K专区
  anime: '26', // 动漫卡通
  people: '6', // 美女模特
  nature: '9', // 风景大片
  minimal: '15', // 小清新
  architecture: '10', // 炫酷时尚
  space: '36', // 4K专区
  cyberpunk: '10', // 炫酷时尚
  custom: '36'
};

const WIKIMEDIA_STYLE_CATS = {
  nature: 'Category:Featured_pictures_of_landscapes',
  architecture: 'Category:Featured_pictures_of_architecture',
  space: 'Category:Featured_pictures_of_astronomy'
};

const PHOTO_STYLE_TERMS = {
  all: '',
  anime: 'anime illustration',
  people: 'portrait fashion beauty',
  nature: 'nature landscape mountain ocean',
  minimal: 'minimalist abstract aesthetic',
  architecture: 'architecture building cityscape',
  space: 'space galaxy nebula aurora',
  cyberpunk: 'cyberpunk neon night city'
};

export function resolveOnlineApiKey(settings, source) {
  const mapVal = settings?.onlineApiKeys?.[source];
  if (typeof mapVal === 'string' && mapVal.trim()) return mapVal.trim();
  if (source === 'wallhaven' && typeof settings?.onlineApiKey === 'string') {
    return settings.onlineApiKey.trim();
  }
  return '';
}

function resolveStyleQuery(settings) {
  if (settings?.onlineStyle === 'custom') {
    return String(settings?.onlineCustomQuery || '').trim();
  }
  return PHOTO_STYLE_TERMS[settings?.onlineStyle] || '';
}

function shuffleArray(items) {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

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
    sorting: 'toplist',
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

  const src = settings.onlineSource;
  if (src === 'wallhaven') {
    const keyVal = resolveOnlineApiKey(settings, 'wallhaven');
    if (cache.style !== settings.onlineStyle) return true;
    if ((cache.categories || '111') !== (settings.onlineCategories || '111')) return true;
    if ((cache.purity || '111') !== (settings.onlinePurity || '111')) return true;
    if ((cache.apiKeyHash || '') !== (keyVal ? '1' : '')) return true;
    if (settings.onlineStyle === 'custom' && (cache.customQuery || '') !== (settings.onlineCustomQuery || '')) {
      return true;
    }
  } else if (src === 'konachan' || src === 'yandere') {
    if ((cache.purity || '111') !== (settings.onlinePurity || '111')) return true;
    if ((cache.customQuery || '') !== (settings.onlineCustomQuery || '')) return true;
  } else if (src === '360' || src === 'wikimedia') {
    if (cache.style !== settings.onlineStyle) return true;
  } else if (src === 'unsplash' || src === 'pexels' || src === 'pixabay') {
    const keyVal = resolveOnlineApiKey(settings, src);
    if (cache.style !== settings.onlineStyle) return true;
    if ((cache.apiKeyHash || '') !== (keyVal ? '1' : '')) return true;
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

async function fetchWallhavenPool(settings) {
  const apiKey = resolveOnlineApiKey(settings, 'wallhaven');
  const url = buildWallhavenSearchUrl(settings.onlineStyle, settings.onlineCustomQuery, 1, {
    categories: settings.onlineCategories,
    purity: settings.onlinePurity,
    apiKey
  });
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Wallhaven HTTP ${res.status}`);
  const data = await res.json();
  const rows = Array.isArray(data?.data) ? data.data : [];
  return shuffleArray(rows)
    .filter((item) => item?.path)
    .map((item) => ({
      imageUrl: item.path,
      title: `${item.resolution || 'HD'} · Wallhaven`,
      credit: `wallhaven.cc · #${item.id}`
    }));
}

async function fetch360Pool(settings) {
  const cid = QH360_STYLE_CIDS[settings.onlineStyle] || '36';
  const start = Math.floor(Math.random() * 6) * 24;
  const buildUrl = (offset) =>
    `http://wallpaper.apc.360.cn/index.php?c=WallPaper&a=getAppsByCategory&cid=${cid}&start=${offset}&count=30&from=360chrome`;

  let res = await fetch(buildUrl(start));
  if (!res.ok) throw new Error(`360 HTTP ${res.status}`);
  let data = await res.json();
  let rows = Array.isArray(data?.data) ? data.data : [];
  if (!rows.length && start > 0) {
    res = await fetch(buildUrl(0));
    if (!res.ok) throw new Error(`360 HTTP ${res.status}`);
    data = await res.json();
    rows = Array.isArray(data?.data) ? data.data : [];
  }

  return shuffleArray(rows)
    .filter((item) => item?.url)
    .map((item) => {
      const cleanTag = String(item.utag || '').trim().split(/\s+/).slice(0, 3).join(' · ');
      return {
        imageUrl: String(item.url).replace(/^http:/i, 'https:'),
        fallbackUrl: String(item.url),
        title: `${item.resolution || 'HD'} · 360壁纸`,
        credit: cleanTag ? `360壁纸 · ${cleanTag}` : `360壁纸 · #${item.id}`
      };
    });
}

async function fetchBooruPool(baseUrl, sourceLabel, creditDomain, settings) {
  const queryTags = String(settings.onlineCustomQuery || '')
    .trim()
    .replace(/\s+/g, '_');
  const tags = queryTags ? `${queryTags} order:random` : 'order:random';
  const res = await fetch(`${baseUrl}/post.json?limit=35&tags=${encodeURIComponent(tags)}`);
  if (!res.ok) throw new Error(`${sourceLabel} HTTP ${res.status}`);
  const posts = await res.json();
  const purity = settings.onlinePurity || '111';
  const allowS = purity[0] === '1';
  const allowQ = purity[1] === '1';
  const allowE = purity[2] === '1';

  const filtered = (Array.isArray(posts) ? posts : []).filter((p) => {
    const url = p?.jpeg_url || p?.sample_url || p?.file_url;
    if (!url) return false;
    if (p.rating === 's') return allowS;
    if (p.rating === 'q') return allowQ;
    if (p.rating === 'e') return allowE;
    return true;
  });

  const landscape = filtered.filter((p) => (p.width || 0) >= (p.height || 0));
  const finalList = landscape.length >= 4 ? landscape : filtered;
  return finalList.map((p) => {
    const largeFile = (p.file_size || 0) > 4_500_000;
    const imageUrl = largeFile && p.sample_url ? p.sample_url : p.jpeg_url || p.sample_url || p.file_url;
    return {
      imageUrl,
      fallbackUrl: p.sample_url || p.file_url,
      title: `${p.width || ''}×${p.height || ''} · ${sourceLabel}`,
      credit: `${creditDomain} · #${p.id}`
    };
  });
}

async function fetchWikimediaPool(settings) {
  const cat = WIKIMEDIA_STYLE_CATS[settings.onlineStyle] || 'Category:Featured_pictures_on_Wikimedia_Commons';
  const url =
    `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*` +
    `&generator=categorymembers&gcmtitle=${encodeURIComponent(cat)}&gcmtype=file&gcmlimit=50` +
    `&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=2560`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Wikimedia HTTP ${res.status}`);
  const data = await res.json();
  const pages = Object.values(data?.query?.pages || {});

  const items = pages
    .map((p) => {
      const info = p?.imageinfo?.[0];
      if (!info || !/^image\/(jpeg|png)$/i.test(info.mime || '')) return null;
      if ((info.width || 0) < 1600 || info.width <= info.height) return null;
      const cleanName = String(p.title || '')
        .replace(/^File:/i, '')
        .replace(/\.[a-z0-9]+$/i, '')
        .replace(/_/g, ' ')
        .slice(0, 48);
      return {
        imageUrl: info.thumburl || info.url,
        title: `${cleanName || 'Featured'} · Wikimedia`,
        credit: 'commons.wikimedia.org · Featured'
      };
    })
    .filter(Boolean);

  return shuffleArray(items);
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

async function fetchUnsplashPool(settings) {
  const apiKey = resolveOnlineApiKey(settings, 'unsplash');
  if (!apiKey) throw new Error('API_KEY_REQUIRED');
  const query = resolveStyleQuery(settings);
  const params = new URLSearchParams({ orientation: 'landscape', count: '20' });
  if (query) params.set('query', query);
  const res = await fetch(`https://api.unsplash.com/photos/random?${params.toString()}`, {
    headers: { Authorization: `Client-ID ${apiKey}` }
  });
  if (res.status === 401 || res.status === 403) throw new Error('API_KEY_INVALID');
  if (!res.ok) throw new Error(`Unsplash HTTP ${res.status}`);
  const rows = await res.json();
  const list = Array.isArray(rows) ? rows : [rows];
  return list
    .filter((p) => p?.urls)
    .map((p) => {
      const imgUrl = p.urls.raw
        ? `${p.urls.raw}${p.urls.raw.includes('?') ? '&' : '?'}w=2560&q=86&fm=jpg&fit=max`
        : p.urls.full || p.urls.regular;
      const author = p.user?.name || 'Unsplash';
      return {
        imageUrl: imgUrl,
        title: `${p.alt_description || author} · Unsplash`.slice(0, 56),
        credit: `Unsplash · ${author}`
      };
    });
}

async function fetchPexelsPool(settings) {
  const apiKey = resolveOnlineApiKey(settings, 'pexels');
  if (!apiKey) throw new Error('API_KEY_REQUIRED');
  const query = resolveStyleQuery(settings);
  const page = Math.floor(Math.random() * 5) + 1;
  const endpoint = query
    ? `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&orientation=landscape&size=large&per_page=30&page=${page}`
    : `https://api.pexels.com/v1/curated?per_page=35&page=${page}`;
  const res = await fetch(endpoint, { headers: { Authorization: apiKey } });
  if (res.status === 401 || res.status === 403) throw new Error('API_KEY_INVALID');
  if (!res.ok) throw new Error(`Pexels HTTP ${res.status}`);
  const data = await res.json();
  const photos = Array.isArray(data?.photos) ? data.photos : [];
  const landscape = photos.filter((p) => (p.width || 0) >= (p.height || 0));
  return shuffleArray(landscape.length >= 4 ? landscape : photos)
    .filter((p) => p?.src?.large2x || p?.src?.original)
    .map((p) => ({
      imageUrl: p.src.large2x || p.src.original,
      fallbackUrl: p.src.landscape || p.src.large,
      title: `${p.alt || p.photographer || 'Photo'} · Pexels`.slice(0, 56),
      credit: `Pexels · ${p.photographer || '#' + p.id}`
    }));
}

async function fetchPixabayPool(settings) {
  const apiKey = resolveOnlineApiKey(settings, 'pixabay');
  if (!apiKey) throw new Error('API_KEY_REQUIRED');
  const query = resolveStyleQuery(settings);
  const params = new URLSearchParams({
    key: apiKey,
    image_type: 'photo',
    orientation: 'horizontal',
    min_width: '1920',
    per_page: '30',
    safesearch: 'false',
    order: 'popular'
  });
  if (query) params.set('q', query);
  const res = await fetch(`https://pixabay.com/api/?${params.toString()}`);
  if (res.status === 400 || res.status === 401 || res.status === 403) throw new Error('API_KEY_INVALID');
  if (!res.ok) throw new Error(`Pixabay HTTP ${res.status}`);
  const data = await res.json();
  const hits = Array.isArray(data?.hits) ? data.hits : [];
  return shuffleArray(hits)
    .filter((p) => p?.largeImageURL || p?.fullHDURL)
    .map((p) => ({
      imageUrl: p.fullHDURL || p.largeImageURL,
      fallbackUrl: p.largeImageURL,
      title: `${(p.tags || 'Photo').split(',')[0]} · Pixabay`,
      credit: `Pixabay · ${p.user || '#' + p.id}`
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

async function downloadAndCompressItem(item) {
  const candidates = [item.imageUrl, item.fallbackUrl].filter(Boolean);
  let lastErr = null;
  for (const url of candidates) {
    try {
      const imgRes = await fetch(url);
      if (!imgRes.ok) throw new Error(`Image HTTP ${imgRes.status}`);
      const blob = await imgRes.blob();
      const dataUrl = await compressBlobToDataUrl(blob);
      const accent = await extractDominantAccent(dataUrl);
      return { dataUrl, accent, resolvedUrl: url };
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Image download failed');
}

/**
 * Fetch next wallpaper from active pool (or refresh pool), compress client-side to WebP data URL,
 * compute dominant accent + hero center luminance, and store offline cache cleanly.
 */
export async function fetchAndCacheOnlineWallpaper(settings, lang, options = {}) {
  const existing = options.existingCache ?? (await readOnlineWallpaperCache());
  const source = ONLINE_WALLPAPER_SOURCES.includes(settings.onlineSource)
    ? settings.onlineSource
    : 'wallhaven';
  const style = settings.onlineStyle || 'all';
  const customQuery = settings.onlineCustomQuery || '';
  const categories = settings.onlineCategories || '111';
  const purity = settings.onlinePurity || '111';
  const activeKey = resolveOnlineApiKey(settings, source);
  const apiKeyHash = activeKey ? '1' : '';

  const sameConfig =
    existing &&
    existing.source === source &&
    (source !== 'wallhaven' ||
      (existing.style === style &&
        (existing.categories || '111') === categories &&
        (existing.purity || '111') === purity &&
        (existing.apiKeyHash || '') === apiKeyHash &&
        (style !== 'custom' || (existing.customQuery || '') === customQuery))) &&
    ((source !== 'konachan' && source !== 'yandere') ||
      ((existing.purity || '111') === purity && (existing.customQuery || '') === customQuery)) &&
    ((source !== '360' && source !== 'wikimedia') || existing.style === style) &&
    ((source !== 'unsplash' && source !== 'pexels' && source !== 'pixabay') ||
      (existing.style === style &&
        (existing.apiKeyHash || '') === apiKeyHash &&
        (style !== 'custom' || (existing.customQuery || '') === customQuery)));

  const poolAge = Date.now() - (Number(existing?.poolFetchedAt) || 0);
  let pool = sameConfig && Array.isArray(existing?.pool) && existing.pool.length && poolAge < 12 * 60 * 60 * 1000
    ? existing.pool
    : null;
  let poolFetchedAt = existing?.poolFetchedAt || Date.now();
  let poolIndex = sameConfig && Number.isFinite(existing?.poolIndex) ? existing.poolIndex + 1 : 0;

  if (!pool || poolIndex >= pool.length) {
    if (source === 'wallhaven') pool = await fetchWallhavenPool(settings);
    else if (source === '360') pool = await fetch360Pool(settings);
    else if (source === 'yandere') pool = await fetchBooruPool('https://yande.re', 'Yande.re', 'yande.re', settings);
    else if (source === 'konachan') pool = await fetchBooruPool('https://konachan.net', 'Konachan', 'konachan.net', settings);
    else if (source === 'wikimedia') pool = await fetchWikimediaPool(settings);
    else if (source === 'picsum') pool = await fetchPicsumPool();
    else if (source === 'unsplash') pool = await fetchUnsplashPool(settings);
    else if (source === 'pexels') pool = await fetchPexelsPool(settings);
    else if (source === 'pixabay') pool = await fetchPixabayPool(settings);
    else pool = await fetchBingPool(lang);

    poolFetchedAt = Date.now();
    poolIndex = 0;
  }

  if (!pool.length) {
    throw new Error('No wallpapers returned from source');
  }

  const maxAttempts = Math.min(4, pool.length);
  let lastDownloadErr = null;
  let usedIndex = poolIndex % pool.length;
  if (existing?.imageUrl && pool.length > 1 && pool[usedIndex]?.imageUrl === existing.imageUrl) {
    usedIndex = (usedIndex + 1) % pool.length;
  }
  const startIndex = usedIndex;
  let chosen = pool[startIndex];
  let processed = null;

  for (let offset = 0; offset < maxAttempts; offset++) {
    usedIndex = (startIndex + offset) % pool.length;
    chosen = pool[usedIndex];
    try {
      processed = await downloadAndCompressItem(chosen);
      break;
    } catch (err) {
      lastDownloadErr = err;
    }
  }

  if (!processed) {
    throw lastDownloadErr || new Error('Unable to download wallpaper');
  }

  const nextCache = {
    source,
    style,
    categories,
    purity,
    apiKeyHash,
    customQuery,
    imageUrl: processed.resolvedUrl,
    title: chosen.title,
    credit: chosen.credit,
    dataUrl: processed.dataUrl,
    accent: processed.accent,
    fetchedAt: Date.now(),
    poolFetchedAt,
    pool,
    poolIndex: usedIndex
  };
  await writeOnlineWallpaperCache(nextCache);
  return nextCache;
}
