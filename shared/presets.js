import { LANGUAGE_LS_KEY, resolveLanguage } from './i18n.js';

export const STORAGE_KEY = 'airwall_settings';
export const COLOR_SCHEME_LS_KEY = 'airwall-color-scheme';

export const WALLPAPER_PRESETS = [
  {
    id: 'ether-mist',
    name: '晴空微风',
    subtitle: 'Ether Mist',
    light: {
      base: '#dff1ff',
      grad1: '#7dd3fc',
      grad2: '#a5b4fc',
      grad3: '#bae6fd',
      orb1: 'rgba(14, 165, 233, 0.56)',
      orb2: 'rgba(99, 102, 241, 0.44)',
      orb3: 'rgba(56, 189, 248, 0.42)',
      accent: '#0369a1'
    },
    dark: {
      base: '#050f22',
      grad1: '#0c3560',
      grad2: '#251e62',
      grad3: '#07405d',
      orb1: 'rgba(56, 189, 248, 0.48)',
      orb2: 'rgba(129, 140, 248, 0.44)',
      orb3: 'rgba(14, 165, 233, 0.36)',
      accent: '#38bdf8'
    }
  },
  {
    id: 'aurora-silk',
    name: '极光轻纱',
    subtitle: 'Aurora Silk',
    light: {
      base: '#dcfcf0',
      grad1: '#6ee7b7',
      grad2: '#7dd3fc',
      grad3: '#c4b5fd',
      orb1: 'rgba(16, 185, 129, 0.50)',
      orb2: 'rgba(14, 165, 233, 0.48)',
      orb3: 'rgba(168, 85, 247, 0.38)',
      accent: '#047857'
    },
    dark: {
      base: '#03151b',
      grad1: '#064e3b',
      grad2: '#0c3a5e',
      grad3: '#2e1659',
      orb1: 'rgba(16, 185, 129, 0.46)',
      orb2: 'rgba(34, 211, 238, 0.40)',
      orb3: 'rgba(168, 85, 247, 0.38)',
      accent: '#34d399'
    }
  },
  {
    id: 'peach-cloud',
    name: '暮色云岚',
    subtitle: 'Sunset Cloud',
    light: {
      base: '#ffedf2',
      grad1: '#fdba74',
      grad2: '#f9a8d4',
      grad3: '#c4b5fd',
      orb1: 'rgba(249, 115, 22, 0.48)',
      orb2: 'rgba(236, 72, 153, 0.44)',
      orb3: 'rgba(139, 92, 246, 0.40)',
      accent: '#be185d'
    },
    dark: {
      base: '#190a1a',
      grad1: '#531838',
      grad2: '#381956',
      grad3: '#552116',
      orb1: 'rgba(244, 114, 182, 0.42)',
      orb2: 'rgba(251, 146, 60, 0.36)',
      orb3: 'rgba(168, 85, 247, 0.42)',
      accent: '#f472b6'
    }
  },
  {
    id: 'glacier-glass',
    name: '冰川棱镜',
    subtitle: 'Glacier Prism',
    light: {
      base: '#e2effc',
      grad1: '#93c5fd',
      grad2: '#bae6fd',
      grad3: '#e0e7ff',
      orb1: 'rgba(59, 130, 246, 0.44)',
      orb2: 'rgba(34, 211, 238, 0.42)',
      orb3: 'rgba(165, 180, 252, 0.42)',
      accent: '#1d4ed8'
    },
    dark: {
      base: '#070e1c',
      grad1: '#14335c',
      grad2: '#164e63',
      grad3: '#1e1b4b',
      orb1: 'rgba(96, 165, 250, 0.42)',
      orb2: 'rgba(34, 211, 238, 0.36)',
      orb3: 'rgba(129, 140, 248, 0.34)',
      accent: '#60a5fa'
    }
  },
  {
    id: 'forest-dew',
    name: '森氧晨露',
    subtitle: 'Forest Dew',
    light: {
      base: '#e5f9eb',
      grad1: '#86efac',
      grad2: '#99f6e4',
      grad3: '#bef264',
      orb1: 'rgba(34, 197, 94, 0.46)',
      orb2: 'rgba(20, 184, 166, 0.44)',
      orb3: 'rgba(163, 230, 53, 0.34)',
      accent: '#15803d'
    },
    dark: {
      base: '#04140d',
      grad1: '#0e3f28',
      grad2: '#0b3b3c',
      grad3: '#1f3b16',
      orb1: 'rgba(52, 211, 153, 0.40)',
      orb2: 'rgba(45, 212, 191, 0.34)',
      orb3: 'rgba(132, 204, 22, 0.28)',
      accent: '#4ade80'
    }
  },
  {
    id: 'obsidian-air',
    name: '曜石微澜',
    subtitle: 'Obsidian Air',
    light: {
      base: '#eaeaff',
      grad1: '#a5b4fc',
      grad2: '#c4b5fd',
      grad3: '#93c5fd',
      orb1: 'rgba(99, 102, 241, 0.46)',
      orb2: 'rgba(139, 92, 246, 0.40)',
      orb3: 'rgba(56, 189, 248, 0.38)',
      accent: '#4338ca'
    },
    dark: {
      base: '#05070e',
      grad1: '#1a2042',
      grad2: '#2d1c52',
      grad3: '#0c233c',
      orb1: 'rgba(129, 140, 248, 0.44)',
      orb2: 'rgba(56, 189, 248, 0.34)',
      orb3: 'rgba(167, 139, 250, 0.38)',
      accent: '#818cf8'
    }
  }
];

export const SEARCH_ENGINES = [
  { id: 'google', name: 'Google', url: 'https://www.google.com/search?q=' },
  { id: 'bing', name: 'Bing', url: 'https://www.bing.com/search?q=' },
  { id: 'duckduckgo', name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=' },
  { id: 'baidu', name: '百度', url: 'https://www.baidu.com/s?wd=' },
  { id: 'github', name: 'GitHub', url: 'https://github.com/search?q=' }
];

export const DEFAULT_SHORTCUTS_EN = [
  { id: 'sc-github', title: 'GitHub', url: 'https://github.com' },
  { id: 'sc-google', title: 'Google', url: 'https://www.google.com' },
  { id: 'sc-youtube', title: 'YouTube', url: 'https://www.youtube.com' },
  { id: 'sc-notion', title: 'Notion', url: 'https://www.notion.so' },
  { id: 'sc-wiki', title: 'Wikipedia', url: 'https://www.wikipedia.org' },
  { id: 'sc-reddit', title: 'Reddit', url: 'https://www.reddit.com' }
];

export const DEFAULT_SHORTCUTS_ZH = [
  { id: 'sc-github', title: 'GitHub', url: 'https://github.com' },
  { id: 'sc-google', title: 'Google', url: 'https://www.google.com' },
  { id: 'sc-bilibili', title: 'Bilibili', url: 'https://www.bilibili.com' },
  { id: 'sc-zhihu', title: '知乎', url: 'https://www.zhihu.com' },
  { id: 'sc-notion', title: 'Notion', url: 'https://www.notion.so' },
  { id: 'sc-youtube', title: 'YouTube', url: 'https://www.youtube.com' }
];

export const DEFAULT_SHORTCUTS = DEFAULT_SHORTCUTS_EN;

export function getDefaultShortcuts(language) {
  return resolveLanguage(language) === 'zh-CN' ? DEFAULT_SHORTCUTS_ZH : DEFAULT_SHORTCUTS_EN;
}

export const DEFAULT_SETTINGS = {
  language: 'auto', // 'auto' | 'en' | 'zh-CN'
  colorScheme: 'system', // 'system' | 'light' | 'dark'
  presetId: 'ether-mist',
  customWallpaper: '', // Compressed local data URL or empty
  motionEnabled: true,
  blurStrength: 22, // px (8 - 40)
  glassOpacity: 46, // % (25 - 90)
  overlayDim: 8, // % (0 - 60)
  searchEngine: 'google',
  use24Hour: true,
  showSeconds: false,
  showGreeting: true,
  showSearch: true,
  showShortcuts: true,
  showFocusNote: true,
  onboardingDismissed: false,
  focusNote: '',
  shortcuts: DEFAULT_SHORTCUTS
};

function clampNumber(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

export function mergeWithDefaults(raw) {
  const safe = raw && typeof raw === 'object' ? raw : {};
  const language =
    safe.language === 'en' || safe.language === 'zh-CN' || safe.language === 'auto'
      ? safe.language
      : DEFAULT_SETTINGS.language;

  const rawShortcuts = Array.isArray(safe.shortcuts) ? safe.shortcuts : getDefaultShortcuts(language);
  const shortcuts = rawShortcuts
    .map((item, idx) => {
      if (!item || typeof item !== 'object') return null;
      const title = String(item.title ?? '').trim().slice(0, 24);
      const url = sanitizeUrl(item.url);
      if (!title || !url) return null;
      return {
        id: typeof item.id === 'string' && item.id ? item.id : `sc-${idx}`,
        title,
        url
      };
    })
    .filter(Boolean);

  const colorScheme =
    safe.colorScheme === 'light' || safe.colorScheme === 'dark' || safe.colorScheme === 'system'
      ? safe.colorScheme
      : DEFAULT_SETTINGS.colorScheme;

  const presetId = WALLPAPER_PRESETS.some((p) => p.id === safe.presetId)
    ? safe.presetId
    : DEFAULT_SETTINGS.presetId;

  const searchEngine = SEARCH_ENGINES.some((e) => e.id === safe.searchEngine)
    ? safe.searchEngine
    : DEFAULT_SETTINGS.searchEngine;

  const onboardingDismissed =
    typeof safe.onboardingDismissed === 'boolean'
      ? safe.onboardingDismissed
      : Boolean(raw && typeof raw === 'object');

  return {
    ...DEFAULT_SETTINGS,
    language,
    colorScheme,
    presetId,
    customWallpaper:
      typeof safe.customWallpaper === 'string' && safe.customWallpaper.startsWith('data:image/')
        ? safe.customWallpaper
        : '',
    motionEnabled: typeof safe.motionEnabled === 'boolean' ? safe.motionEnabled : DEFAULT_SETTINGS.motionEnabled,
    blurStrength: clampNumber(safe.blurStrength, 4, 40, DEFAULT_SETTINGS.blurStrength),
    glassOpacity: clampNumber(safe.glassOpacity, 25, 90, DEFAULT_SETTINGS.glassOpacity),
    overlayDim: clampNumber(safe.overlayDim, 0, 60, DEFAULT_SETTINGS.overlayDim),
    searchEngine,
    use24Hour: typeof safe.use24Hour === 'boolean' ? safe.use24Hour : DEFAULT_SETTINGS.use24Hour,
    showSeconds: typeof safe.showSeconds === 'boolean' ? safe.showSeconds : DEFAULT_SETTINGS.showSeconds,
    showGreeting: typeof safe.showGreeting === 'boolean' ? safe.showGreeting : DEFAULT_SETTINGS.showGreeting,
    showSearch: typeof safe.showSearch === 'boolean' ? safe.showSearch : DEFAULT_SETTINGS.showSearch,
    showShortcuts: typeof safe.showShortcuts === 'boolean' ? safe.showShortcuts : DEFAULT_SETTINGS.showShortcuts,
    showFocusNote: typeof safe.showFocusNote === 'boolean' ? safe.showFocusNote : DEFAULT_SETTINGS.showFocusNote,
    onboardingDismissed,
    focusNote: typeof safe.focusNote === 'string' ? safe.focusNote.slice(0, 80) : '',
    shortcuts
  };
}

export async function loadSettings() {
  try {
    if (globalThis.chrome?.storage?.local) {
      const result = await chrome.storage.local.get(STORAGE_KEY);
      return mergeWithDefaults(result[STORAGE_KEY]);
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    return mergeWithDefaults(raw ? JSON.parse(raw) : null);
  } catch (error) {
    console.error('Failed to load AirWall settings:', error);
    return mergeWithDefaults(null);
  }
}

export async function saveSettings(patch) {
  const current = await loadSettings();
  const next = mergeWithDefaults({ ...current, ...patch });
  if (globalThis.chrome?.storage?.local) {
    await chrome.storage.local.set({ [STORAGE_KEY]: next });
  } else {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage fallback errors outside extension context.
    }
  }
  syncColorSchemePreference(next.colorScheme);
  syncLanguagePreference(next.language);
  return next;
}

export function syncLanguagePreference(language) {
  const resolved = resolveLanguage(language);
  document.documentElement.lang = resolved;
  try {
    if (language === 'en' || language === 'zh-CN') {
      localStorage.setItem(LANGUAGE_LS_KEY, language);
    } else {
      localStorage.removeItem(LANGUAGE_LS_KEY);
    }
  } catch {
    // Ignore localStorage restrictions.
  }
  return resolved;
}

export function syncColorSchemePreference(scheme) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  const resolved = scheme === 'light' || scheme === 'dark' ? scheme : 'light dark';
  if (meta) {
    meta.setAttribute('content', resolved);
  }
  try {
    if (scheme === 'light' || scheme === 'dark') {
      localStorage.setItem(COLOR_SCHEME_LS_KEY, scheme);
    } else {
      localStorage.removeItem(COLOR_SCHEME_LS_KEY);
    }
  } catch {
    // Ignore localStorage restrictions.
  }
}

export function getPresetById(id) {
  return WALLPAPER_PRESETS.find((preset) => preset.id === id) ?? WALLPAPER_PRESETS[0];
}

export function applyPresetVariables(targetEl, settings) {
  const preset = getPresetById(settings.presetId);
  const { light, dark } = preset;

  const pairs = [
    ['--aw-base', light.base, dark.base],
    ['--aw-grad-1', light.grad1, dark.grad1],
    ['--aw-grad-2', light.grad2, dark.grad2],
    ['--aw-grad-3', light.grad3, dark.grad3],
    ['--aw-orb-1', light.orb1, dark.orb1],
    ['--aw-orb-2', light.orb2, dark.orb2],
    ['--aw-orb-3', light.orb3, dark.orb3],
    ['--aw-accent', light.accent, dark.accent]
  ];

  for (const [name, lightVal, darkVal] of pairs) {
    targetEl.style.setProperty(`${name}-light`, lightVal);
    targetEl.style.setProperty(`${name}-dark`, darkVal);
  }

  targetEl.style.setProperty('--aw-blur', `${settings.blurStrength}px`);
  targetEl.style.setProperty('--aw-glass-alpha', `${settings.glassOpacity / 100}`);
  targetEl.style.setProperty('--aw-dim-alpha', `${settings.overlayDim / 100}`);
}

export function sanitizeUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.href;
  } catch {
    return null;
  }
}
