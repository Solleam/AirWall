import { getDefaultShortcuts, sanitizeUrl } from './presets.js';

export const MAX_IMPORTED_SHORTCUTS = 16;

function normalizeUrlKey(safeUrl) {
  try {
    const parsed = new URL(safeUrl);
    const pathname = parsed.pathname.replace(/\/+$/, '');
    return `${parsed.origin.toLowerCase()}${pathname}${parsed.search}`;
  } catch {
    return safeUrl.toLowerCase();
  }
}

function deriveShortcutTitle(rawTitle, safeUrl) {
  const cleaned = String(rawTitle || '').replace(/\s+/g, ' ').trim();
  if (cleaned) return Array.from(cleaned).slice(0, 24).join('');
  try {
    const host = new URL(safeUrl).hostname.replace(/^www\./i, '');
    return Array.from(host).slice(0, 24).join('') || 'Link';
  } catch {
    return 'Link';
  }
}

/**
 * Merges external URL candidates into an existing shortcut list,
 * deduplicating by normalized URL and capping at maxTotal.
 */
export function mergeImportedShortcuts(candidates, existing = [], maxTotal = MAX_IMPORTED_SHORTCUTS) {
  const result = Array.isArray(existing) ? [...existing] : [];
  const seen = new Set(result.map((item) => normalizeUrlKey(item.url)));
  const usedIds = new Set(result.map((item) => item.id));
  let added = 0;
  const stamp = Date.now();

  for (let i = 0; i < (candidates?.length || 0); i++) {
    if (result.length >= maxTotal) break;
    const raw = candidates[i];
    if (!raw || typeof raw !== 'object') continue;
    const rawUrl = String(raw.url || '').trim();
    if (!/^https?:\/\//i.test(rawUrl)) continue;
    const safeUrl = sanitizeUrl(rawUrl);
    if (!safeUrl) continue;

    const key = normalizeUrlKey(safeUrl);
    if (seen.has(key)) continue;

    seen.add(key);
    let seq = result.length;
    let id = `sc-imp-${stamp}-${seq}`;
    while (usedIds.has(id)) {
      seq++;
      id = `sc-imp-${stamp}-${seq}`;
    }
    usedIds.add(id);

    result.push({
      id,
      title: deriveShortcutTitle(raw.title, safeUrl),
      url: safeUrl
    });
    added++;
  }

  return { shortcuts: result, added };
}

export async function getChromeTopSites() {
  if (!globalThis.chrome?.topSites?.get) return [];
  return new Promise((resolve) => {
    let settled = false;
    const finish = (items) => {
      if (settled) return;
      settled = true;
      resolve(Array.isArray(items) ? items : []);
    };
    try {
      const maybePromise = chrome.topSites.get((items) => finish(items));
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise.then(finish, () => finish([]));
      }
    } catch {
      finish([]);
    }
  });
}

function collectBookmarkEntries(nodes, out = [], limit = MAX_IMPORTED_SHORTCUTS * 2) {
  for (const node of nodes || []) {
    if (out.length >= limit) break;
    if (node.url) {
      out.push({ title: node.title, url: node.url });
    } else if (Array.isArray(node.children)) {
      collectBookmarkEntries(node.children, out, limit);
    }
  }
  return out;
}

export async function getChromeBookmarksBarItems() {
  if (!globalThis.chrome?.bookmarks?.getTree) return [];
  return new Promise((resolve) => {
    let settled = false;
    const finish = (tree) => {
      if (settled) return;
      settled = true;
      if (!Array.isArray(tree) || !tree.length) {
        resolve([]);
        return;
      }
      const rootChildren = tree[0]?.children || tree;
      const barNode =
        rootChildren.find((n) => n.folderType === 'bookmarks-bar' || n.id === '1') ||
        rootChildren[0];
      const items = collectBookmarkEntries(barNode?.children || rootChildren);
      resolve(items);
    };
    try {
      const maybePromise = chrome.bookmarks.getTree((tree) => finish(tree));
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise.then(finish, () => finish([]));
      }
    } catch {
      finish([]);
    }
  });
}

export async function buildInitialInstallShortcuts(language = 'auto') {
  const topSites = await getChromeTopSites();
  const { shortcuts } = mergeImportedShortcuts(topSites, [], MAX_IMPORTED_SHORTCUTS);
  if (shortcuts.length > 0) {
    return shortcuts;
  }
  return getDefaultShortcuts(language);
}
