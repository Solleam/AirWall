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

function collectBookmarkEntries(nodes, out = [], limit = 160) {
  for (const node of nodes || []) {
    if (out.length >= limit) break;
    if (node.url) {
      if (/^https?:\/\//i.test(String(node.url).trim())) {
        out.push({ title: node.title, url: node.url });
      }
    } else if (Array.isArray(node.children)) {
      collectBookmarkEntries(node.children, out, limit);
    }
  }
  return out;
}

/** Extract HTTP/HTTPS bookmark candidates, preferring synced/local Bookmarks Bar nodes with tree fallback. */
export function extractBookmarkBarItems(tree) {
  if (!Array.isArray(tree) || !tree.length) return [];
  const rootChildren = Array.isArray(tree[0]?.children) ? tree[0].children : tree;

  // Chrome 134+ account sync can place an empty local id:'1' bar before the synced account bar.
  const barNodes = rootChildren.filter(
    (n) => n && (n.folderType === 'bookmarks-bar' || n.id === '1')
  );
  barNodes.sort((a, b) => Number(Boolean(b.syncing)) - Number(Boolean(a.syncing)));

  const fromBars = [];
  for (const bar of barNodes) {
    collectBookmarkEntries(bar.children, fromBars);
  }
  if (fromBars.length > 0) return fromBars;

  // Fallback to other root bookmark folders (e.g., Other/Mobile bookmarks) if Bookmarks Bar is empty.
  const fallback = [];
  for (const folder of rootChildren) {
    if (barNodes.includes(folder)) continue;
    if (folder.url && /^https?:\/\//i.test(String(folder.url).trim())) {
      fallback.push({ title: folder.title, url: folder.url });
    } else if (Array.isArray(folder.children)) {
      collectBookmarkEntries(folder.children, fallback);
    }
  }
  return fallback;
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
  for (let attempt = 0; attempt < 4; attempt++) {
    if (globalThis.chrome?.bookmarks?.getTree) break;
    if (attempt < 3) await new Promise((r) => setTimeout(r, 60));
  }
  if (!globalThis.chrome?.bookmarks?.getTree) return null;

  return new Promise((resolve) => {
    let settled = false;
    const finish = (tree) => {
      if (settled) return;
      settled = true;
      if (globalThis.chrome?.runtime?.lastError) {
        resolve([]);
        return;
      }
      resolve(extractBookmarkBarItems(tree));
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
