import { evaluateMathExpression } from './math-eval.js';
import { SEARCH_ENGINES } from './presets.js';

export const HUB_COMMANDS = [
  { id: 'mirror', aliases: ['mirror', 'camera', 'zipai', '自拍镜'], titleZh: '打开前置自拍镜', titleEn: 'Open Selfie Mirror' },
  { id: 'calculator', aliases: ['calc', 'calculator', 'jisuanqi', '计算器'], titleZh: '打开计算器', titleEn: 'Open Calculator' },
  { id: 'notes', aliases: ['notes', 'note', 'beiwanglu', '贴纸', '便签'], titleZh: '打开备忘录贴纸', titleEn: 'Open Sticky Notes' },
  { id: 'noise', aliases: ['noise', 'rain', 'white', '白噪音'], titleZh: '打开白噪音混音', titleEn: 'Open White Noise' },
  { id: 'pomodoro', aliases: ['pomo', 'pomodoro', 'focus', '番茄'], titleZh: '打开番茄专注钟', titleEn: 'Open Pomodoro Timer' },
  { id: 'tank', aliases: ['tank', 'battle', '坦克'], titleZh: '打开坦克大战', titleEn: 'Play Tank Battle' },
  { id: 'tetris', aliases: ['tetris', 'block', '俄罗斯方块'], titleZh: '打开俄罗斯方块', titleEn: 'Play Tetris' },
  { id: '', aliases: ['hub', 'tools', 'games', '工具', '游戏'], titleZh: '进入工具与小游戏大厅', titleEn: 'Open Tools & Games Hub' }
];

export const AI_TARGETS = [
  { id: 'ai-chatgpt', name: 'ChatGPT', url: 'https://chatgpt.com/?q={q}' },
  { id: 'ai-claude', name: 'Claude', url: 'https://claude.ai/new?q={q}' },
  { id: 'ai-gemini', name: 'Gemini', url: 'https://gemini.google.com/app' },
  { id: 'ai-deepseek', name: 'DeepSeek', url: 'https://chat.deepseek.com/' },
  { id: 'ai-kimi', name: 'Kimi', url: 'https://kimi.moonshot.cn/' },
  { id: 'ai-perplexity', name: 'Perplexity', url: 'https://www.perplexity.ai/search?q={q}' }
];

const ENGINE_ALIASES = {
  g: 'google',
  google: 'google',
  b: 'bing',
  bing: 'bing',
  bd: 'baidu',
  baidu: 'baidu',
  ddg: 'duckduckgo',
  duck: 'duckduckgo',
  gh: 'github',
  github: 'github'
};

async function searchBookmarks(query) {
  if (!globalThis.chrome?.bookmarks?.search) return [];
  try {
    const items = await chrome.bookmarks.search(query);
    return (items || [])
      .filter((n) => /^https?:\/\//i.test(String(n.url || '')))
      .slice(0, 4)
      .map((n) => ({ title: n.title || n.url, url: n.url }));
  } catch {
    return [];
  }
}

async function searchHistory(query) {
  if (!globalThis.chrome?.history?.search) return [];
  try {
    const items = await chrome.history.search({ text: query, maxResults: 4 });
    return (items || [])
      .filter((n) => /^https?:\/\//i.test(String(n.url || '')))
      .slice(0, 4)
      .map((n) => ({ title: n.title || n.url, url: n.url }));
  } catch {
    return [];
  }
}

/**
 * Build smart OmniBox suggestions for calculator (=), AI prompts (ai ), engine switches (@),
 * Hub tools (/), local shortcuts, bookmarks, and browser history.
 */
export async function buildOmniSuggestions(rawQuery, ctx) {
  const { settings, lang } = ctx;
  const zh = lang === 'zh-CN';
  const trimmed = String(rawQuery || '').trim();
  if (!trimmed) return [];

  const suggestions = [];

  // 1. Instant Calculator: `= 12 * (3 + 4)`
  if (trimmed.startsWith('=')) {
    const expr = trimmed.slice(1).trim();
    if (expr) {
      try {
        const val = evaluateMathExpression(expr);
        if (val !== null) {
          suggestions.push({
            kind: 'calc',
            badge: '=',
            title: String(val),
            subtitle: zh ? `${expr} · 回车复制结果` : `${expr} · Enter to copy`,
            value: String(val)
          });
          return suggestions;
        }
      } catch {
        suggestions.push({
          kind: 'hint',
          badge: '=',
          title: zh ? '继续输入算式…' : 'Keep typing expression…',
          subtitle: zh ? '支持 + - * / () %' : 'Supports + - * / () %'
        });
        return suggestions;
      }
    }
  }

  // 2. AI Prompt Launcher: `ai summarize this`
  if (/^ai(\s+|$)/i.test(trimmed)) {
    const prompt = trimmed.slice(2).trim();
    const sortedAi = [...AI_TARGETS].sort((a, b) =>
      a.id === settings.preferredAiId ? -1 : b.id === settings.preferredAiId ? 1 : 0
    );
    for (const ai of sortedAi.slice(0, 4)) {
      const targetUrl = prompt && ai.url.includes('{q}')
        ? ai.url.replace('{q}', encodeURIComponent(prompt))
        : ai.url.replace('?q={q}', '');
      suggestions.push({
        kind: 'ai',
        badge: 'AI',
        title: prompt ? (zh ? `向 ${ai.name} 提问` : `Ask ${ai.name}`) : (zh ? `打开 ${ai.name}` : `Open ${ai.name}`),
        subtitle: prompt || (zh ? '输入问题后按回车复制并直达' : 'Type prompt then Enter to copy & open'),
        aiName: ai.name,
        prompt,
        url: targetUrl
      });
    }
    return suggestions;
  }

  // 3. Engine quick switch: `@g query` or `@gh query`
  if (trimmed.startsWith('@')) {
    const [token, ...rest] = trimmed.slice(1).split(/\s+/);
    const lowerTok = (token || '').toLowerCase();
    const qText = rest.join(' ').trim();
    for (const [alias, engineId] of Object.entries(ENGINE_ALIASES)) {
      if (!lowerTok || alias.startsWith(lowerTok) || engineId.startsWith(lowerTok)) {
        const eng = SEARCH_ENGINES.find((e) => e.id === engineId);
        if (!eng || suggestions.some((s) => s.engineId === eng.id)) continue;
        suggestions.push({
          kind: 'engine',
          badge: '@',
          engineId: eng.id,
          query: qText,
          title: qText ? `${eng.name}: ${qText}` : (zh ? `切换到 ${eng.name}` : `Switch to ${eng.name}`),
          subtitle: zh ? `@${alias} · 回车立即使用` : `@${alias} · Enter to use`
        });
      }
    }
    return suggestions.slice(0, 5);
  }

  // 4. Hub Slash Commands: `/mirror`, `/tank`, `/notes`
  if (trimmed.startsWith('/')) {
    const kw = trimmed.slice(1).toLowerCase();
    for (const cmd of HUB_COMMANDS) {
      if (!kw || cmd.aliases.some((a) => a.toLowerCase().includes(kw))) {
        suggestions.push({
          kind: 'hub',
          badge: '/',
          toolId: cmd.id,
          title: zh ? cmd.titleZh : cmd.titleEn,
          subtitle: cmd.id ? `/hub/hub.html?tool=${cmd.id}` : '/hub/hub.html'
        });
      }
    }
    return suggestions.slice(0, 6);
  }

  // 5. Shortcut, Bookmark, and History matches
  const qLower = trimmed.toLowerCase();
  const seenUrls = new Set();
  const allShortcuts = (settings.workspaces || []).flatMap((ws) => ws.shortcuts || []);
  for (const sc of allShortcuts) {
    if (suggestions.length >= 4) break;
    if (sc.title.toLowerCase().includes(qLower) || sc.url.toLowerCase().includes(qLower)) {
      if (seenUrls.has(sc.url)) continue;
      seenUrls.add(sc.url);
      suggestions.push({
        kind: 'url',
        badge: zh ? '快捷' : 'Pin',
        title: sc.title,
        subtitle: sc.url,
        url: sc.url
      });
    }
  }

  if (trimmed.length >= 2) {
    const [bms, hist] = await Promise.all([searchBookmarks(trimmed), searchHistory(trimmed)]);
    for (const bm of bms) {
      if (suggestions.length >= 7) break;
      if (seenUrls.has(bm.url)) continue;
      seenUrls.add(bm.url);
      suggestions.push({ kind: 'url', badge: zh ? '书签' : 'BM', title: bm.title, subtitle: bm.url, url: bm.url });
    }
    for (const h of hist) {
      if (suggestions.length >= 8) break;
      if (seenUrls.has(h.url)) continue;
      seenUrls.add(h.url);
      suggestions.push({ kind: 'url', badge: zh ? '历史' : 'Hist', title: h.title, subtitle: h.url, url: h.url });
    }
  }

  return suggestions;
}
