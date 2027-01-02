import { resolveLanguage } from '../shared/i18n.js';
import { ONLINE_WALLPAPER_CACHE_KEY, readOnlineWallpaperCache } from '../shared/online-wallpaper.js';
import {
  applyPresetVariables,
  loadSettings,
  mergeWithDefaults,
  sanitizeUrl,
  STORAGE_KEY,
  syncColorSchemePreference,
  syncLanguagePreference
} from '../shared/presets.js';
import { mountMirror } from './tools/mirror.js';
import { mountCalculator } from './tools/calculator.js';
import { mountNotes } from './tools/notes.js';
import { mountNoise } from './tools/noise.js';
import { mountPomodoro } from './tools/pomodoro.js';
import { mountTetris } from './tools/tetris.js';
import { mountTankBattle } from './tools/tank.js';
import { AI_PROMPT_SNIPPETS, BUILTIN_AI_TOOLS, loadCustomAiTools, saveCustomAiTools } from './tools/ai-directory.js';

let settings = mergeWithDefaults(null);
let onlineCache = null;
let activeFilter = 'all';
let customAiTools = [];
let activeCleanup = null;
let activeToolId = null;
let toastTimer = null;

const systemDarkMedia = window.matchMedia('(prefers-color-scheme: dark)');
const reducedMotionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');

// DOM refs
const wallpaperEl = document.getElementById('wallpaper');
const customWallpaperImg = document.getElementById('custom-wallpaper-img');
const backNewtabLabel = document.getElementById('hub-back-newtab-label');
const hubTitleEl = document.getElementById('hub-title');
const hubSubtitleEl = document.getElementById('hub-subtitle');
const hubTabsEl = document.getElementById('hub-tabs');
const tabAll = document.getElementById('tab-all');
const tabTools = document.getElementById('tab-tools');
const tabGames = document.getElementById('tab-games');
const tabAi = document.getElementById('tab-ai');

const launchpadEl = document.getElementById('hub-launchpad');
const stageEl = document.getElementById('hub-stage');
const stageBackBtn = document.getElementById('hub-stage-back');
const stageBackLabel = document.getElementById('hub-stage-back-label');
const stageBadge = document.getElementById('hub-stage-badge');
const stageTitle = document.getElementById('hub-stage-title');
const stageHint = document.getElementById('hub-stage-hint');
const stageBody = document.getElementById('hub-stage-body');
const statusToast = document.getElementById('status-toast');

// Custom AI Modal refs
const aiDialog = document.getElementById('ai-dialog');
const aiForm = document.getElementById('ai-form');
const aiModalTitle = document.getElementById('ai-modal-title');
const aiModalClose = document.getElementById('ai-modal-close');
const aiNameLabel = document.getElementById('ai-name-label');
const aiNameInput = document.getElementById('ai-name-input');
const aiUrlLabel = document.getElementById('ai-url-label');
const aiUrlInput = document.getElementById('ai-url-input');
const aiDescLabel = document.getElementById('ai-desc-label');
const aiDescInput = document.getElementById('ai-desc-input');
const aiUrlError = document.getElementById('ai-url-error');
const aiCancelBtn = document.getElementById('ai-cancel-btn');
const aiSaveBtn = document.getElementById('ai-save-btn');

const BUILTIN_APPS = [
  {
    id: 'mirror',
    category: 'tools',
    accent: '#0ea5e9',
    glyph: '◎',
    titleZh: '自拍镜',
    titleEn: 'Selfie Mirror',
    tagZh: '摄像头',
    tagEn: 'Camera',
    descZh: '调用电脑前置摄像头，支持镜像翻转、屏幕补光与本地拍照保存。',
    descEn: 'Front webcam mirror with horizontal flip, ring light, and local snapshot.',
    mount: mountMirror
  },
  {
    id: 'calculator',
    category: 'tools',
    accent: '#6366f1',
    glyph: '∑',
    titleZh: '计算器',
    titleEn: 'Calculator',
    tagZh: '算式',
    tagEn: 'Math',
    descZh: '支持括号算式、键盘直输、计算历史回填与结果一键复制。',
    descEn: 'Expression calculator with keyboard entry, history tape, and quick copy.',
    mount: mountCalculator
  },
  {
    id: 'notes',
    category: 'tools',
    accent: '#f59e0b',
    glyph: '✎',
    titleZh: '备忘录贴纸',
    titleEn: 'Sticky Notes',
    tagZh: '便签',
    tagEn: 'Notes',
    descZh: '多色玻璃便利贴，支持置顶与本地自动保存，随时捕捉灵感。',
    descEn: 'Color-tinted frosted sticky notes with pinning and automatic local save.',
    mount: mountNotes
  },
  {
    id: 'noise',
    category: 'tools',
    accent: '#10b981',
    glyph: '〰',
    titleZh: '白噪音混音',
    titleEn: 'White Noise',
    tagZh: '声景',
    tagEn: 'Audio',
    descZh: '纯 Web Audio 合成春雨、海浪、壁炉、林风与专注粉噪，可自由混音与定时。',
    descEn: 'Synthesized rain, ocean, fireplace, wind, and pink noise mixer with sleep timer.',
    mount: mountNoise
  },
  {
    id: 'pomodoro',
    category: 'tools',
    accent: '#ec4899',
    glyph: '◷',
    titleZh: '番茄专注钟',
    titleEn: 'Pomodoro',
    tagZh: '计时',
    tagEn: 'Focus',
    descZh: '25 分钟深度专注与休息轮换计时，结束附带轻柔提示音。',
    descEn: 'Classic 25m focus & break timer with gentle audio chime.',
    mount: mountPomodoro
  },
  {
    id: 'tank',
    category: 'games',
    accent: '#ef4444',
    glyph: '◈',
    titleZh: '坦克大战',
    titleEn: 'Tank Battle',
    tagZh: '街机',
    tagEn: 'Arcade',
    descZh: '经典俯视巷战射击，摧毁砖墙守卫基地，支持键盘与触屏按键。',
    descEn: 'Top-down arcade tank defense with destructible walls and enemy waves.',
    mount: mountTankBattle
  },
  {
    id: 'tetris',
    category: 'games',
    accent: '#8b5cf6',
    glyph: '▦',
    titleZh: '俄罗斯方块',
    titleEn: 'Tetris',
    tagZh: '益智',
    tagEn: 'Puzzle',
    descZh: '支持幽灵落点预览、暂存方块、硬降落与本地最高分记录。',
    descEn: 'Classic 10×20 puzzle with ghost preview, hold slot, hard drop, and high score.',
    mount: mountTetris
  }
];

function getLang() {
  return resolveLanguage(settings.language);
}

function showToast(msg) {
  statusToast.textContent = msg;
  statusToast.classList.add('is-visible');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    statusToast.classList.remove('is-visible');
  }, 2400);
}

function applyAppearance() {
  syncColorSchemePreference(settings.colorScheme);
  if (settings.onlineWallpaperEnabled && settings.autoAccent && onlineCache?.accent) {
    settings.customAccent = onlineCache.accent;
  }
  applyPresetVariables(document.documentElement, settings);
  const activeSrc = settings.onlineWallpaperEnabled && onlineCache?.dataUrl
    ? onlineCache.dataUrl
    : settings.customWallpaper;
  const hasCustom = Boolean(activeSrc);
  wallpaperEl.dataset.hasCustom = String(hasCustom);
  customWallpaperImg.src = hasCustom ? activeSrc : '';
  const allowMotion = settings.motionEnabled && !reducedMotionMedia.matches;
  wallpaperEl.dataset.motion = allowMotion ? 'running' : 'paused';
}

function applyCopy() {
  const zh = getLang() === 'zh-CN';
  document.documentElement.lang = getLang();
  document.title = zh ? '工具与小游戏 · AirWall' : 'Tools & Games · AirWall';
  backNewtabLabel.textContent = zh ? '返回新标签页' : 'Back to New Tab';
  hubTitleEl.textContent = zh ? '工具 / 小游戏' : 'Tools & Games';
  hubSubtitleEl.textContent = zh
    ? 'AirWall 轻量化桌面工具箱 · 100% 本地隐私零埋点'
    : 'AirWall lightweight utilities & games · 100% local privacy';
  tabAll.textContent = zh ? '全部' : 'All';
  tabTools.textContent = zh ? '实用小工具' : 'Utilities';
  tabGames.textContent = zh ? '经典小游戏' : 'Mini Games';
  tabAi.textContent = zh ? 'AI 工具' : 'AI Tools';
  stageBackLabel.textContent = zh ? '返回列表' : 'Back to Hub';
  stageHint.textContent = zh ? 'Esc 返回' : 'Esc to close';

  aiModalTitle.textContent = zh ? '添加自定义 AI 工具' : 'Add Custom AI Tool';
  aiNameLabel.textContent = zh ? '名称' : 'Name';
  aiUrlLabel.textContent = zh ? '网址' : 'URL';
  aiDescLabel.textContent = zh ? '简介（可选）' : 'Note (optional)';
  aiUrlError.textContent = zh ? '请输入有效的 http 或 https 网址。' : 'Please enter a valid http or https URL.';
  aiCancelBtn.textContent = zh ? '取消' : 'Cancel';
  aiSaveBtn.textContent = zh ? '添加' : 'Add';
}

async function closeActiveTool() {
  if (typeof activeCleanup === 'function') {
    try {
      await activeCleanup();
    } catch {
      // Ignore cleanup errors.
    }
    activeCleanup = null;
  }
  activeToolId = null;
  stageBody.replaceChildren();
  stageEl.hidden = true;
  launchpadEl.hidden = false;
  hubTabsEl.hidden = false;
}

async function openTool(app) {
  await closeActiveTool();
  const zh = getLang() === 'zh-CN';
  activeToolId = app.id;
  launchpadEl.hidden = true;
  hubTabsEl.hidden = true;
  stageEl.hidden = false;
  stageBadge.textContent = zh ? app.tagZh : app.tagEn;
  stageTitle.textContent = zh ? app.titleZh : app.titleEn;

  const res = await app.mount(stageBody, {
    lang: getLang(),
    showToast
  });
  activeCleanup = res?.destroy || null;
}

function createAppCard(app) {
  const zh = getLang() === 'zh-CN';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'hub-card';
  btn.dataset.toolId = app.id;
  btn.style.setProperty('--card-accent', app.accent);

  const icon = document.createElement('span');
  icon.className = 'hub-card-icon';
  icon.textContent = app.glyph;

  const body = document.createElement('div');
  body.className = 'hub-card-body';

  const top = document.createElement('div');
  top.className = 'hub-card-top';
  const title = document.createElement('h3');
  title.className = 'hub-card-title';
  title.textContent = zh ? app.titleZh : app.titleEn;
  const tag = document.createElement('span');
  tag.className = 'hub-card-tag';
  tag.textContent = zh ? app.tagZh : app.tagEn;
  top.append(title, tag);

  const desc = document.createElement('p');
  desc.className = 'hub-card-desc';
  desc.textContent = zh ? app.descZh : app.descEn;

  body.append(top, desc);
  btn.append(icon, body);
  btn.addEventListener('click', () => openTool(app));
  return btn;
}

function createAiCard(item, isCustom = false) {
  const zh = getLang() === 'zh-CN';
  const link = document.createElement('a');
  link.className = 'hub-card';
  link.href = item.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.style.setProperty('--card-accent', item.accent || '#6366f1');

  const icon = document.createElement('span');
  icon.className = 'hub-card-icon';
  icon.textContent = item.badge || Array.from(item.name || 'A')[0].toUpperCase();

  const body = document.createElement('div');
  body.className = 'hub-card-body';

  const top = document.createElement('div');
  top.className = 'hub-card-top';
  const title = document.createElement('h3');
  title.className = 'hub-card-title';
  title.textContent = item.name;
  const tag = document.createElement('span');
  tag.className = 'hub-card-tag';
  tag.textContent = zh ? (item.tagZh || '自定义') : (item.tagEn || 'Custom');
  top.append(title, tag);

  const desc = document.createElement('p');
  desc.className = 'hub-card-desc';
  desc.textContent = zh ? (item.descZh || item.url) : (item.descEn || item.url);

  body.append(top, desc);
  link.append(icon, body);

  if (isCustom) {
    const wrapper = document.createElement('div');
    wrapper.className = 'hub-card-wrap';

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'hub-card-remove';
    removeBtn.textContent = '×';
    removeBtn.setAttribute('aria-label', zh ? `删除 ${item.name}` : `Remove ${item.name}`);
    removeBtn.addEventListener('click', async () => {
      customAiTools = customAiTools.filter((entry) => entry.id !== item.id);
      await saveCustomAiTools(customAiTools);
      renderLaunchpad();
      showToast(zh ? `已移除 ${item.name}` : `Removed ${item.name}`);
    });
    wrapper.append(link, removeBtn);
    return wrapper;
  }

  return link;
}

function renderSection(titleText, cards, extraHeaderEl = null) {
  const sec = document.createElement('section');
  sec.className = 'hub-section';

  const head = document.createElement('div');
  head.className = 'hub-section-head';
  const h2 = document.createElement('h2');
  h2.className = 'hub-section-title';
  h2.textContent = titleText;
  head.appendChild(h2);
  if (extraHeaderEl) head.appendChild(extraHeaderEl);

  const grid = document.createElement('div');
  grid.className = 'hub-grid';
  for (const card of cards) grid.appendChild(card);

  sec.append(head, grid);
  return sec;
}

function renderLaunchpad() {
  const zh = getLang() === 'zh-CN';
  launchpadEl.replaceChildren();

  if (activeFilter === 'all' || activeFilter === 'tools') {
    const toolCards = BUILTIN_APPS.filter((a) => a.category === 'tools').map(createAppCard);
    launchpadEl.appendChild(renderSection(zh ? '实用小工具' : 'Desktop Utilities', toolCards));
  }

  if (activeFilter === 'all' || activeFilter === 'games') {
    const gameCards = BUILTIN_APPS.filter((a) => a.category === 'games').map(createAppCard);
    launchpadEl.appendChild(renderSection(zh ? '经典小游戏' : 'Arcade Mini Games', gameCards));
  }

  if (activeFilter === 'all' || activeFilter === 'ai') {
    const addAiBtn = document.createElement('button');
    addAiBtn.type = 'button';
    addAiBtn.className = 'ghost-btn hub-add-ai-btn';
    addAiBtn.id = 'hub-add-ai-btn';
    addAiBtn.textContent = zh ? '+ 添加 AI 工具' : '+ Add AI Link';
    addAiBtn.addEventListener('click', () => {
      aiForm.reset();
      aiUrlError.hidden = true;
      aiDialog.showModal();
      aiNameInput.focus();
    });

    const aiCards = [
      ...BUILTIN_AI_TOOLS.map((item) => createAiCard(item, false)),
      ...customAiTools.map((item) => createAiCard(item, true))
    ];
    const aiSection = renderSection(zh ? 'AI 效率工具' : 'AI Directory', aiCards, addAiBtn);
    const promptBar = document.createElement('div');
    promptBar.className = 'ai-prompt-bar';
    const promptLabel = document.createElement('span');
    promptLabel.className = 'ai-prompt-label';
    promptLabel.textContent = zh ? '常用指令模板（点击复制）：' : 'Quick prompts (click to copy):';
    promptBar.appendChild(promptLabel);
    for (const snip of AI_PROMPT_SNIPPETS) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'ai-prompt-chip';
      chip.textContent = zh ? snip.labelZh : snip.labelEn;
      chip.addEventListener('click', async () => {
        const text = zh ? snip.textZh : snip.textEn;
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          // Ignore clipboard errors.
        }
        showToast(zh ? `已复制「${snip.labelZh}」指令，打开任意 AI 粘贴即可` : `Copied "${snip.labelEn}" prompt`);
      });
      promptBar.appendChild(chip);
    }
    aiSection.insertBefore(promptBar, aiSection.lastElementChild);
    launchpadEl.appendChild(aiSection);
  }
}

function bindEvents() {
  hubTabsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.hub-tab');
    if (!btn) return;
    activeFilter = btn.dataset.filter || 'all';
    for (const tab of hubTabsEl.querySelectorAll('.hub-tab')) {
      const selected = tab === btn;
      tab.classList.toggle('is-active', selected);
      tab.setAttribute('aria-selected', String(selected));
    }
    renderLaunchpad();
  });

  stageBackBtn.addEventListener('click', closeActiveTool);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeToolId && !aiDialog.open) {
      closeActiveTool();
    }
  });

  aiModalClose.addEventListener('click', () => aiDialog.close());
  aiCancelBtn.addEventListener('click', () => aiDialog.close());
  aiForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = aiNameInput.value.trim().slice(0, 24);
    const url = sanitizeUrl(aiUrlInput.value);
    const desc = aiDescInput.value.trim().slice(0, 36);
    if (!name || !url) {
      aiUrlError.hidden = false;
      return;
    }
    const zh = getLang() === 'zh-CN';
    customAiTools.push({
      id: `ai-custom-${Date.now()}`,
      name,
      url,
      descZh: desc || url,
      descEn: desc || url,
      tagZh: '自定义',
      tagEn: 'Custom',
      accent: '#0ea5e9'
    });
    await saveCustomAiTools(customAiTools);
    aiDialog.close();
    renderLaunchpad();
    showToast(zh ? `已添加 ${name}` : `Added ${name}`);
  });

  window.addEventListener('pagehide', () => {
    if (typeof activeCleanup === 'function') {
      activeCleanup();
      activeCleanup = null;
    }
  });

  systemDarkMedia.addEventListener('change', applyAppearance);
  reducedMotionMedia.addEventListener('change', applyAppearance);

  if (globalThis.chrome?.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      if (changes[STORAGE_KEY]) {
        settings = mergeWithDefaults(changes[STORAGE_KEY].newValue);
        syncLanguagePreference(settings.language);
        applyAppearance();
        applyCopy();
        renderLaunchpad();
      }
      if (changes[ONLINE_WALLPAPER_CACHE_KEY]) {
        onlineCache = changes[ONLINE_WALLPAPER_CACHE_KEY].newValue || null;
        applyAppearance();
      }
    });
  }
}

async function init() {
  settings = await loadSettings();
  onlineCache = await readOnlineWallpaperCache();
  syncLanguagePreference(settings.language);
  customAiTools = await loadCustomAiTools();
  applyAppearance();
  applyCopy();
  renderLaunchpad();
  bindEvents();

  const initialTool = new URLSearchParams(window.location.search).get('tool');
  if (initialTool) {
    const matched = BUILTIN_APPS.find((a) => a.id === initialTool);
    if (matched) await openTool(matched);
  }
}

init();
