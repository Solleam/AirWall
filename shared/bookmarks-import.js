import { sanitizeUrl } from './presets.js';

export const MAX_BOOKMARK_IMPORT = 16;

function normalizeUrlKey(safeUrl) {
  try {
    const parsed = new URL(safeUrl);
    const pathname = parsed.pathname.replace(/\/+$/, '');
    return `${parsed.origin.toLowerCase()}${pathname}${parsed.search}`;
  } catch {
    return safeUrl.toLowerCase();
  }
}

function deriveTitle(rawTitle, safeUrl) {
  const cleaned = String(rawTitle || '').replace(/\s+/g, ' ').trim();
  if (cleaned) return Array.from(cleaned).slice(0, 24).join('');
  try {
    const host = new URL(safeUrl).hostname.replace(/^www\./i, '');
    return Array.from(host).slice(0, 24).join('') || 'Link';
  } catch {
    return 'Link';
  }
}

function collectBookmarkEntries(nodes, out = [], limit = MAX_BOOKMARK_IMPORT * 2) {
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

export function mergeBookmarkCandidates(candidates, existing = [], maxTotal = MAX_BOOKMARK_IMPORT) {
  const result = Array.isArray(existing) ? [...existing] : [];
  const seen = new Set(result.map((item) => normalizeUrlKey(item.url)));
  const usedIds = new Set(result.map((item) => item.id));
  const stamp = Date.now();
  let added = 0;

  for (const raw of candidates || []) {
    if (result.length >= maxTotal) break;
    if (!raw || typeof raw !== 'object') continue;
    const rawUrl = String(raw.url || '').trim();
    if (!/^https?:\/\//i.test(rawUrl)) continue;
    const safeUrl = sanitizeUrl(rawUrl);
    if (!safeUrl) continue;

    const key = normalizeUrlKey(safeUrl);
    if (seen.has(key)) continue;

    seen.add(key);
    let seq = result.length;
    let id = `sc-bm-${stamp}-${seq}`;
    while (usedIds.has(id)) {
      seq++;
      id = `sc-bm-${stamp}-${seq}`;
    }
    usedIds.add(id);

    result.push({
      id,
      title: deriveTitle(raw.title, safeUrl),
      url: safeUrl
    });
    added++;
  }

  return { shortcuts: result, added };
}

export async function readBookmarksBarItems() {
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
      resolve(collectBookmarkEntries(barNode?.children || rootChildren));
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
