import { DEFAULT_SETTINGS, STORAGE_KEY } from '../shared/presets.js';

const MAX_ICON_BYTES = 2 * 1024 * 1024;

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function inferImageMime(url, headerType) {
  const clean = (headerType || '').split(';')[0].trim().toLowerCase();
  const lowerUrl = url.toLowerCase();
  if (clean && clean !== 'application/octet-stream' && clean !== 'text/plain') {
    return clean;
  }
  if (lowerUrl.includes('.svg')) return 'image/svg+xml';
  if (lowerUrl.includes('.png')) return 'image/png';
  if (lowerUrl.includes('.webp')) return 'image/webp';
  if (lowerUrl.includes('.ico')) return 'image/x-icon';
  return clean || 'image/png';
}

async function fetchIconAsDataUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(parsed.href, {
      credentials: 'omit',
      cache: 'no-cache',
      signal: controller.signal,
      headers: {
        Accept: 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8'
      }
    });
    if (!res.ok) return null;

    const rawType = (res.headers.get('content-type') || '').toLowerCase();
    if (rawType.includes('text/html')) return null;

    const buffer = await res.arrayBuffer();
    if (!buffer.byteLength || buffer.byteLength > MAX_ICON_BYTES) return null;

    const mime = inferImageMime(parsed.href, rawType);
    const b64 = arrayBufferToBase64(buffer);
    return `data:${mime};base64,${b64}`;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

chrome.runtime.onInstalled.addListener(async (details) => {
  try {
    if (details.reason === 'install') {
      const existing = await chrome.storage.local.get(STORAGE_KEY);
      if (!existing[STORAGE_KEY]) {
        await chrome.storage.local.set({ [STORAGE_KEY]: DEFAULT_SETTINGS });
      }
    }
  } catch (error) {
    console.error('AirWall failed to initialize default settings:', error);
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== 'AIRWALL_FETCH_ICON' || typeof message.url !== 'string') {
    return false;
  }
  fetchIconAsDataUrl(message.url)
    .then((dataUrl) => sendResponse({ ok: Boolean(dataUrl), dataUrl }))
    .catch(() => sendResponse({ ok: false, dataUrl: null }));
  return true;
});
