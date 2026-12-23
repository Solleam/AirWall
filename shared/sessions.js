import { sanitizeUrl } from './presets.js';

export const SESSIONS_KEY = 'airwall_tab_sessions';

function queryPerm(method, perms) {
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
      const maybe = method.call(chrome.permissions, perms, done);
      if (maybe && typeof maybe.then === 'function') {
        maybe.then(done, (e) => { if (!settled) { settled = true; reject(e); } });
      }
    } catch (e) {
      reject(e);
    }
  });
}

export async function ensureOptionalPermission(permissionName) {
  const api = globalThis.chrome?.permissions;
  if (!api?.request) return true;
  if (api.contains) {
    const has = await queryPerm(api.contains, { permissions: [permissionName] }).catch(() => false);
    if (has) return true;
  }
  return queryPerm(api.request, { permissions: [permissionName] });
}

export async function loadTabSessions() {
  try {
    if (globalThis.chrome?.storage?.local) {
      const res = await chrome.storage.local.get(SESSIONS_KEY);
      return Array.isArray(res?.[SESSIONS_KEY]) ? res[SESSIONS_KEY] : [];
    }
    const raw = localStorage.getItem(SESSIONS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function writeTabSessions(sessions) {
  const clean = Array.isArray(sessions) ? sessions.slice(0, 12) : [];
  try {
    if (globalThis.chrome?.storage?.local) {
      await chrome.storage.local.set({ [SESSIONS_KEY]: clean });
    } else {
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(clean));
    }
  } catch {
    // Ignore storage limits.
  }
  return clean;
}

export async function saveCurrentWindowSession(nameOverride = '') {
  const granted = await ensureOptionalPermission('tabs');
  if (!granted) return { status: 'denied', count: 0 };

  if (!globalThis.chrome?.tabs?.query) return { status: 'unavailable', count: 0 };
  const tabs = await chrome.tabs.query({ currentWindow: true });
  const webTabs = [];
  const seen = new Set();

  for (const tab of tabs || []) {
    const url = sanitizeUrl(tab.url || tab.pendingUrl);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const title = String(tab.title || '').trim().slice(0, 48) || new URL(url).hostname;
    webTabs.push({ title, url });
  }

  if (!webTabs.length) return { status: 'empty', count: 0 };

  const now = new Date();
  const stamp = `${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const session = {
    id: `sess-${Date.now()}`,
    name: String(nameOverride || '').trim().slice(0, 32) || stamp,
    createdAt: Date.now(),
    tabs: webTabs
  };

  const existing = await loadTabSessions();
  const next = await writeTabSessions([session, ...existing]);
  return { status: 'saved', count: webTabs.length, session, sessions: next };
}

export async function restoreTabSession(session) {
  const urls = (session?.tabs || []).map((t) => sanitizeUrl(t.url)).filter(Boolean);
  if (!urls.length) return 0;

  if (globalThis.chrome?.windows?.create) {
    await chrome.windows.create({ url: urls });
    return urls.length;
  }
  if (globalThis.chrome?.tabs?.create) {
    for (const url of urls) {
      await chrome.tabs.create({ url, active: false });
    }
    return urls.length;
  }
  for (const url of urls) {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
  return urls.length;
}
