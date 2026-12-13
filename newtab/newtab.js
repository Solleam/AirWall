import {
  DEFAULT_SETTINGS,
  SEARCH_ENGINES,
  STORAGE_KEY,
  WALLPAPER_PRESETS,
  applyPresetVariables,
  getPresetById,
  loadSettings,
  mergeWithDefaults,
  sanitizeUrl,
  saveSettings,
  syncColorSchemePreference
} from '../shared/presets.js';

let settings = mergeWithDefaults(null);
let editingShortcutId = null;
let toastTimer = null;

const systemDarkMedia = window.matchMedia('(prefers-color-scheme: dark)');

// DOM refs
const wallpaperEl = document.getElementById('wallpaper');
const customWallpaperImg = document.getElementById('custom-wallpaper-img');
const activePresetLabel = document.getElementById('active-preset-label');
const motionToggleBtn = document.getElementById('motion-toggle-btn');
const motionToggleText = document.getElementById('motion-toggle-text');
const openSettingsBtn = document.getElementById('open-settings-btn');
const closeSettingsBtn = document.getElementById('close-settings-btn');
const settingsDrawer = document.getElementById('settings-drawer');

const greetingTextEl = document.getElementById('greeting-text');
const clockTimeEl = document.getElementById('clock-time');
const clockDateEl = document.getElementById('clock-date');

const searchSection = document.getElementById('search-section');
const searchForm = document.getElementById('search-form');
const searchEngineSelect = document.getElementById('search-engine');
const searchInput = document.getElementById('search-input');

const shortcutsSection = document.getElementById('shortcuts-section');
const shortcutsGrid = document.getElementById('shortcuts-grid');

const focusSection = document.getElementById('focus-section');
const focusNoteInput = document.getElementById('focus-note-input');
const statusToast = document.getElementById('status-toast');

// Settings controls
const schemeButtons = document.querySelectorAll('[data-scheme]');
const systemSchemeHint = document.getElementById('system-scheme-hint');
const presetGrid = document.getElementById('preset-grid');
const wallpaperFileInput = document.getElementById('wallpaper-file-input');
const clearWallpaperBtn = document.getElementById('clear-wallpaper-btn');
const blurRange = document.getElementById('blur-range');
const blurValue = document.getElementById('blur-value');
const opacityRange = document.getElementById('opacity-range');
const opacityValue = document.getElementById('opacity-value');
const dimRange = document.getElementById('dim-range');
const dimValue = document.getElementById('dim-value');

const toggleMotion = document.getElementById('toggle-motion');
const toggle24h = document.getElementById('toggle-24h');
const toggleSeconds = document.getElementById('toggle-seconds');
const toggleGreeting = document.getElementById('toggle-greeting');
const toggleSearch = document.getElementById('toggle-search');
const toggleShortcuts = document.getElementById('toggle-shortcuts');
const toggleFocus = document.getElementById('toggle-focus');

const exportConfigBtn = document.getElementById('export-config-btn');
const importConfigInput = document.getElementById('import-config-input');
const resetConfigBtn = document.getElementById('reset-config-btn');

// Shortcut modal
const shortcutDialog = document.getElementById('shortcut-dialog');
const shortcutForm = document.getElementById('shortcut-form');
const shortcutModalTitle = document.getElementById('shortcut-modal-title');
const shortcutTitleInput = document.getElementById('shortcut-title-input');
const shortcutUrlInput = document.getElementById('shortcut-url-input');
const shortcutUrlError = document.getElementById('shortcut-url-error');
const deleteShortcutBtn = document.getElementById('delete-shortcut-btn');
const cancelShortcutBtn = document.getElementById('cancel-shortcut-btn');
const closeShortcutModalBtn = document.getElementById('close-shortcut-modal-btn');

function showToast(message) {
  statusToast.textContent = message;
  statusToast.classList.add('is-visible');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    statusToast.classList.remove('is-visible');
  }, 2400);
}

function getGreeting(hour) {
  if (hour < 6) return '夜深了 · 注意休息';
  if (hour < 11) return '早安 · 清晨轻风';
  if (hour < 14) return '午安 · 保持专注';
  if (hour < 18) return '下午好 · 从容向前';
  return '晚上好 · 静谧时光';
}

function updateClock() {
  const now = new Date();
  const timeFmt = new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: settings.showSeconds ? '2-digit' : undefined,
    hour12: !settings.use24Hour
  });
  const dateFmt = new Intl.DateTimeFormat('zh-CN', {
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  });

  clockTimeEl.textContent = timeFmt.format(now);
  clockTimeEl.setAttribute('datetime', now.toISOString());
  clockDateEl.textContent = dateFmt.format(now);
  greetingTextEl.textContent = getGreeting(now.getHours());
}

function isDarkEffective() {
  if (settings.colorScheme === 'dark') return true;
  if (settings.colorScheme === 'light') return false;
  return systemDarkMedia.matches;
}

function renderPresets() {
  const darkMode = isDarkEffective();
  presetGrid.replaceChildren();

  for (const preset of WALLPAPER_PRESETS) {
    const palette = darkMode ? preset.dark : preset.light;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-card';
    btn.setAttribute('aria-pressed', String(settings.presetId === preset.id && !settings.customWallpaper));

    const swatch = document.createElement('span');
    swatch.className = 'preset-swatch';
    swatch.style.background = `linear-gradient(135deg, ${palette.grad1}, ${palette.grad2}, ${palette.accent})`;

    const meta = document.createElement('span');
    meta.className = 'preset-meta';

    const nameEl = document.createElement('span');
    nameEl.className = 'preset-name';
    nameEl.textContent = preset.name;

    const subEl = document.createElement('span');
    subEl.className = 'preset-sub';
    subEl.textContent = preset.subtitle;

    meta.append(nameEl, subEl);
    btn.append(swatch, meta);

    btn.addEventListener('click', async () => {
      await updateAndApply({ presetId: preset.id, customWallpaper: '' });
      showToast(`已切换壁纸主题：${preset.name}`);
    });

    presetGrid.appendChild(btn);
  }
}

function renderShortcuts() {
  shortcutsGrid.replaceChildren();

  for (const item of settings.shortcuts) {
    const card = document.createElement('a');
    card.className = 'shortcut-card';
    card.href = item.url;
    card.rel = 'noopener noreferrer';

    const badge = document.createElement('span');
    badge.className = 'shortcut-badge';
    badge.textContent = Array.from(item.title.trim())[0]?.toUpperCase() || 'A';

    const title = document.createElement('span');
    title.className = 'shortcut-title';
    title.textContent = item.title;

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'shortcut-edit-btn';
    editBtn.setAttribute('aria-label', `编辑 ${item.title}`);
    editBtn.textContent = '⋯';
    editBtn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      openShortcutModal(item);
    });

    card.append(badge, title, editBtn);
    shortcutsGrid.appendChild(card);
  }

  const addBtn = document.createElement('button');
  addBtn.type = 'button';
  addBtn.className = 'shortcut-add-btn';
  addBtn.setAttribute('aria-label', '添加快捷方式');

  const plusIcon = document.createElement('span');
  plusIcon.className = 'shortcut-add-icon';
  plusIcon.setAttribute('aria-hidden', 'true');
  plusIcon.textContent = '+';

  const addLabel = document.createElement('span');
  addLabel.className = 'shortcut-title';
  addLabel.textContent = '添加快捷';

  addBtn.append(plusIcon, addLabel);
  addBtn.addEventListener('click', () => openShortcutModal(null));
  shortcutsGrid.appendChild(addBtn);
}

function renderSettingsUI() {
  const activePreset = getPresetById(settings.presetId);
  activePresetLabel.textContent = settings.customWallpaper ? '自定义壁纸' : activePreset.name;

  // Motion button (label changes dynamically; no aria-pressed to avoid AT confusion)
  const paused = !settings.motionEnabled;
  wallpaperEl.dataset.motion = paused ? 'paused' : 'running';
  motionToggleBtn.dataset.paused = String(paused);
  motionToggleBtn.setAttribute('aria-label', paused ? '播放背景动效' : '暂停背景动效');
  motionToggleText.textContent = paused ? '动效已暂停' : '动效运行中';

  // Custom wallpaper
  if (settings.customWallpaper) {
    customWallpaperImg.src = settings.customWallpaper;
    wallpaperEl.dataset.hasCustom = 'true';
    clearWallpaperBtn.hidden = false;
  } else {
    customWallpaperImg.removeAttribute('src');
    wallpaperEl.dataset.hasCustom = 'false';
    clearWallpaperBtn.hidden = true;
  }

  // Scheme buttons
  for (const btn of schemeButtons) {
    btn.setAttribute('aria-checked', String(btn.dataset.scheme === settings.colorScheme));
  }
  const sysLabel = systemDarkMedia.matches ? '深色' : '浅色';
  systemSchemeHint.textContent = `当前系统外观为：${sysLabel}`;

  // Sliders
  blurRange.value = String(settings.blurStrength);
  blurValue.textContent = `${settings.blurStrength}px`;
  opacityRange.value = String(settings.glassOpacity);
  opacityValue.textContent = `${settings.glassOpacity}%`;
  dimRange.value = String(settings.overlayDim);
  dimValue.textContent = `${settings.overlayDim}%`;

  // Toggles
  toggleMotion.checked = settings.motionEnabled;
  toggle24h.checked = settings.use24Hour;
  toggleSeconds.checked = settings.showSeconds;
  toggleGreeting.checked = settings.showGreeting;
  toggleSearch.checked = settings.showSearch;
  toggleShortcuts.checked = settings.showShortcuts;
  toggleFocus.checked = settings.showFocusNote;

  // Visibility
  greetingTextEl.hidden = !settings.showGreeting;
  searchSection.hidden = !settings.showSearch;
  shortcutsSection.hidden = !settings.showShortcuts;
  focusSection.hidden = !settings.showFocusNote;

  if (document.activeElement !== focusNoteInput) {
    focusNoteInput.value = settings.focusNote;
  }
  searchEngineSelect.value = settings.searchEngine;

  renderPresets();
  renderShortcuts();
  updateClock();
}

function applyAll() {
  syncColorSchemePreference(settings.colorScheme);
  applyPresetVariables(document.documentElement, settings);
  renderSettingsUI();
}

async function updateAndApply(patch) {
  settings = await saveSettings(patch);
  applyAll();
}

function populateSearchEngines() {
  searchEngineSelect.replaceChildren();
  for (const engine of SEARCH_ENGINES) {
    const option = document.createElement('option');
    option.value = engine.id;
    option.textContent = engine.name;
    searchEngineSelect.appendChild(option);
  }
}

function handleSearchSubmit() {
  const query = searchInput.value.trim();
  if (!query) return;

  // Direct URL navigation if input looks like a domain/URL
  const looksLikeUrl = /^(https?:\/\/)|^([a-zA-Z0-9-]+\.[a-zA-Z]{2,})(\/.*)?$/.test(query) && !query.includes(' ');
  if (looksLikeUrl) {
    const directUrl = sanitizeUrl(query);
    if (directUrl) {
      window.location.assign(directUrl);
      return;
    }
  }

  const engine = SEARCH_ENGINES.find((item) => item.id === settings.searchEngine) ?? SEARCH_ENGINES[0];
  window.location.assign(`${engine.url}${encodeURIComponent(query)}`);
}

function openShortcutModal(shortcut) {
  shortcutUrlError.hidden = true;
  if (shortcut) {
    editingShortcutId = shortcut.id;
    shortcutModalTitle.textContent = '编辑快捷方式';
    shortcutTitleInput.value = shortcut.title;
    shortcutUrlInput.value = shortcut.url;
    deleteShortcutBtn.hidden = false;
  } else {
    editingShortcutId = null;
    shortcutModalTitle.textContent = '添加快捷方式';
    shortcutTitleInput.value = '';
    shortcutUrlInput.value = '';
    deleteShortcutBtn.hidden = true;
  }
  shortcutDialog.showModal();
  shortcutTitleInput.focus();
}

function setupLightDismissFallback(dialogEl) {
  if ('closedBy' in HTMLDialogElement.prototype) return;
  dialogEl.addEventListener('click', (event) => {
    if (event.target !== dialogEl) return;
    const rect = dialogEl.getBoundingClientRect();
    const inside =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    if (!inside) dialogEl.close();
  });
}

async function compressImageToDataUrl(file) {
  const bitmap = await createImageBitmap(file);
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

  const webp = canvas.toDataURL('image/webp', 0.85);
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.85);
}

function bindEvents() {
  // Motion quick toggle
  motionToggleBtn.addEventListener('click', async () => {
    await updateAndApply({ motionEnabled: !settings.motionEnabled });
    showToast(settings.motionEnabled ? '已开启背景动态微风' : '已暂停背景动效');
  });

  // Settings Drawer
  openSettingsBtn.addEventListener('click', () => {
    settingsDrawer.showModal();
    openSettingsBtn.setAttribute('aria-expanded', 'true');
  });

  closeSettingsBtn.addEventListener('click', () => {
    settingsDrawer.close();
  });

  settingsDrawer.addEventListener('close', () => {
    openSettingsBtn.setAttribute('aria-expanded', 'false');
  });

  setupLightDismissFallback(settingsDrawer);
  setupLightDismissFallback(shortcutDialog);

  // Scheme controls
  for (const btn of schemeButtons) {
    btn.addEventListener('click', async () => {
      await updateAndApply({ colorScheme: btn.dataset.scheme });
    });
  }

  systemDarkMedia.addEventListener('change', () => {
    renderPresets();
    renderSettingsUI();
  });

  // Search (IME-safe Enter submit)
  searchEngineSelect.addEventListener('change', async () => {
    await updateAndApply({ searchEngine: searchEngineSelect.value });
  });

  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (event.isComposing || event.keyCode === 229) return;
      searchForm.requestSubmit();
    }
  });

  searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    handleSearchSubmit();
  });

  // '/' shortcut focuses search when idle
  document.addEventListener('keydown', (event) => {
    if (
      event.key === '/' &&
      !settingsDrawer.open &&
      !shortcutDialog.open &&
      document.activeElement?.tagName !== 'INPUT' &&
      document.activeElement?.tagName !== 'TEXTAREA' &&
      document.activeElement?.tagName !== 'SELECT'
    ) {
      if (settings.showSearch) {
        event.preventDefault();
        searchInput.focus();
      }
    }
  });

  // Focus note debounce save
  let focusSaveTimer = null;
  focusNoteInput.addEventListener('input', () => {
    if (focusSaveTimer) clearTimeout(focusSaveTimer);
    focusSaveTimer = setTimeout(async () => {
      settings = await saveSettings({ focusNote: focusNoteInput.value });
    }, 280);
  });

  // Custom wallpaper upload
  wallpaperFileInput.addEventListener('change', async () => {
    const file = wallpaperFileInput.files?.[0];
    wallpaperFileInput.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      await updateAndApply({ customWallpaper: dataUrl });
      showToast('已应用本地自定义壁纸');
    } catch (error) {
      console.error('Failed to process wallpaper image:', error);
      showToast('图片解析失败，请更换其他图片');
    }
  });

  clearWallpaperBtn.addEventListener('click', async () => {
    await updateAndApply({ customWallpaper: '' });
    showToast('已清除自定义壁纸，恢复预设主题');
  });

  // Glass sliders (live preview on input, persist on change)
  blurRange.addEventListener('input', () => {
    settings.blurStrength = Number(blurRange.value);
    blurValue.textContent = `${settings.blurStrength}px`;
    applyPresetVariables(document.documentElement, settings);
  });
  blurRange.addEventListener('change', async () => {
    await updateAndApply({ blurStrength: Number(blurRange.value) });
  });

  opacityRange.addEventListener('input', () => {
    settings.glassOpacity = Number(opacityRange.value);
    opacityValue.textContent = `${settings.glassOpacity}%`;
    applyPresetVariables(document.documentElement, settings);
  });
  opacityRange.addEventListener('change', async () => {
    await updateAndApply({ glassOpacity: Number(opacityRange.value) });
  });

  dimRange.addEventListener('input', () => {
    settings.overlayDim = Number(dimRange.value);
    dimValue.textContent = `${settings.overlayDim}%`;
    applyPresetVariables(document.documentElement, settings);
  });
  dimRange.addEventListener('change', async () => {
    await updateAndApply({ overlayDim: Number(dimRange.value) });
  });

  // Feature toggles
  const toggleBindings = [
    [toggleMotion, 'motionEnabled'],
    [toggle24h, 'use24Hour'],
    [toggleSeconds, 'showSeconds'],
    [toggleGreeting, 'showGreeting'],
    [toggleSearch, 'showSearch'],
    [toggleShortcuts, 'showShortcuts'],
    [toggleFocus, 'showFocusNote']
  ];
  for (const [el, key] of toggleBindings) {
    el.addEventListener('change', async () => {
      await updateAndApply({ [key]: el.checked });
    });
  }

  // Shortcut Modal handlers
  closeShortcutModalBtn.addEventListener('click', () => shortcutDialog.close());
  cancelShortcutBtn.addEventListener('click', () => shortcutDialog.close());

  shortcutForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const title = shortcutTitleInput.value.trim();
    const safeUrl = sanitizeUrl(shortcutUrlInput.value);
    if (!title || !safeUrl) {
      shortcutUrlError.hidden = false;
      shortcutUrlInput.focus();
      return;
    }

    const nextShortcuts = [...settings.shortcuts];
    if (editingShortcutId) {
      const idx = nextShortcuts.findIndex((s) => s.id === editingShortcutId);
      if (idx >= 0) {
        nextShortcuts[idx] = { ...nextShortcuts[idx], title, url: safeUrl };
      }
    } else {
      nextShortcuts.push({
        id: `sc-${Date.now()}`,
        title,
        url: safeUrl
      });
    }

    await updateAndApply({ shortcuts: nextShortcuts });
    shortcutDialog.close();
    showToast(editingShortcutId ? '已更新快捷方式' : '已添加快捷方式');
  });

  deleteShortcutBtn.addEventListener('click', async () => {
    if (!editingShortcutId) return;
    const nextShortcuts = settings.shortcuts.filter((s) => s.id !== editingShortcutId);
    await updateAndApply({ shortcuts: nextShortcuts });
    shortcutDialog.close();
    showToast('已删除快捷方式');
  });

  // Export / Import / Reset
  exportConfigBtn.addEventListener('click', () => {
    const exportData = { ...settings, customWallpaper: '' };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'airwall-config.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('已导出 AirWall 主题配置');
  });

  importConfigInput.addEventListener('change', async () => {
    const file = importConfigInput.files?.[0];
    importConfigInput.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const merged = mergeWithDefaults(parsed);
      await chrome.storage.local.set({ [STORAGE_KEY]: merged });
      settings = merged;
      applyAll();
      showToast('已成功导入主题配置');
    } catch {
      showToast('配置文件格式无效');
    }
  });

  resetConfigBtn.addEventListener('click', async () => {
    settings = mergeWithDefaults(DEFAULT_SETTINGS);
    await chrome.storage.local.set({ [STORAGE_KEY]: settings });
    applyAll();
    showToast('已恢复 AirWall 默认主题');
  });

  // Cross-tab / Popup live sync via chrome.storage.onChanged
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local' || !changes[STORAGE_KEY]) return;
    settings = mergeWithDefaults(changes[STORAGE_KEY].newValue);
    applyAll();
  });
}

async function init() {
  populateSearchEngines();
  settings = await loadSettings();
  applyAll();
  bindEvents();
  setInterval(updateClock, 1000);
}

init();
