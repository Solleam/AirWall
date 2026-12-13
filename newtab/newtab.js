import { createTranslator, resolveLanguage } from '../shared/i18n.js';
import {
  DEFAULT_SETTINGS,
  SEARCH_ENGINES,
  STORAGE_KEY,
  WALLPAPER_PRESETS,
  applyPresetVariables,
  getDefaultShortcuts,
  getPresetById,
  loadSettings,
  mergeWithDefaults,
  sanitizeUrl,
  saveSettings,
  syncColorSchemePreference,
  syncLanguagePreference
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
const langToggleBtn = document.getElementById('lang-toggle-btn');
const langToggleText = document.getElementById('lang-toggle-text');
const openSettingsBtn = document.getElementById('open-settings-btn');
const openSettingsText = document.getElementById('open-settings-text');
const closeSettingsBtn = document.getElementById('close-settings-btn');
const settingsDrawer = document.getElementById('settings-drawer');

const greetingTextEl = document.getElementById('greeting-text');
const clockTimeEl = document.getElementById('clock-time');
const clockDateEl = document.getElementById('clock-date');

const searchSection = document.getElementById('search-section');
const searchForm = document.getElementById('search-form');
const searchEngineSelect = document.getElementById('search-engine');
const searchEngineLabel = document.getElementById('search-engine-label');
const searchInput = document.getElementById('search-input');
const searchInputLabel = document.getElementById('search-input-label');
const searchSubmitBtn = document.getElementById('search-submit-btn');

const shortcutsSection = document.getElementById('shortcuts-section');
const shortcutsGrid = document.getElementById('shortcuts-grid');

const focusSection = document.getElementById('focus-section');
const focusTagLabel = document.getElementById('focus-tag-label');
const focusNoteLabel = document.getElementById('focus-note-label');
const focusNoteInput = document.getElementById('focus-note-input');
const statusToast = document.getElementById('status-toast');

// Settings controls
const drawerTitle = document.getElementById('drawer-title');
const drawerSubtitle = document.getElementById('drawer-subtitle');
const headingLanguage = document.getElementById('heading-language');
const languageRadiogroup = document.getElementById('language-radiogroup');
const langButtons = document.querySelectorAll('[data-lang]');
const browserLangHint = document.getElementById('browser-lang-hint');
const headingAppearance = document.getElementById('heading-appearance');
const schemeRadiogroup = document.getElementById('scheme-radiogroup');
const schemeButtons = document.querySelectorAll('[data-scheme]');
const schemeSystemBtn = document.getElementById('scheme-system');
const schemeLightBtn = document.getElementById('scheme-light');
const schemeDarkBtn = document.getElementById('scheme-dark');
const systemSchemeHint = document.getElementById('system-scheme-hint');
const headingPresets = document.getElementById('heading-presets');
const presetGrid = document.getElementById('preset-grid');
const headingCustomWallpaper = document.getElementById('heading-custom-wallpaper');
const uploadImageText = document.getElementById('upload-image-text');
const wallpaperFileInput = document.getElementById('wallpaper-file-input');
const clearWallpaperBtn = document.getElementById('clear-wallpaper-btn');
const wallpaperHintText = document.getElementById('wallpaper-hint-text');
const headingGlass = document.getElementById('heading-glass');
const blurLabel = document.getElementById('blur-label');
const opacityLabel = document.getElementById('opacity-label');
const dimLabel = document.getElementById('dim-label');
const blurRange = document.getElementById('blur-range');
const blurValue = document.getElementById('blur-value');
const opacityRange = document.getElementById('opacity-range');
const opacityValue = document.getElementById('opacity-value');
const dimRange = document.getElementById('dim-range');
const dimValue = document.getElementById('dim-value');

const headingWidgets = document.getElementById('heading-widgets');
const labelToggleMotion = document.getElementById('label-toggle-motion');
const labelToggle24h = document.getElementById('label-toggle-24h');
const labelToggleSeconds = document.getElementById('label-toggle-seconds');
const labelToggleGreeting = document.getElementById('label-toggle-greeting');
const labelToggleSearch = document.getElementById('label-toggle-search');
const labelToggleShortcuts = document.getElementById('label-toggle-shortcuts');
const labelToggleFocus = document.getElementById('label-toggle-focus');

const toggleMotion = document.getElementById('toggle-motion');
const toggle24h = document.getElementById('toggle-24h');
const toggleSeconds = document.getElementById('toggle-seconds');
const toggleGreeting = document.getElementById('toggle-greeting');
const toggleSearch = document.getElementById('toggle-search');
const toggleShortcuts = document.getElementById('toggle-shortcuts');
const toggleFocus = document.getElementById('toggle-focus');

const headingConfig = document.getElementById('heading-config');
const exportConfigBtn = document.getElementById('export-config-btn');
const importConfigLabel = document.getElementById('import-config-label');
const importConfigInput = document.getElementById('import-config-input');
const resetConfigBtn = document.getElementById('reset-config-btn');

// Shortcut modal
const shortcutDialog = document.getElementById('shortcut-dialog');
const shortcutForm = document.getElementById('shortcut-form');
const shortcutModalTitle = document.getElementById('shortcut-modal-title');
const shortcutTitleLabel = document.getElementById('shortcut-title-label');
const shortcutUrlLabel = document.getElementById('shortcut-url-label');
const shortcutTitleInput = document.getElementById('shortcut-title-input');
const shortcutUrlInput = document.getElementById('shortcut-url-input');
const shortcutUrlError = document.getElementById('shortcut-url-error');
const deleteShortcutBtn = document.getElementById('delete-shortcut-btn');
const cancelShortcutBtn = document.getElementById('cancel-shortcut-btn');
const saveShortcutBtn = document.getElementById('save-shortcut-btn');
const closeShortcutModalBtn = document.getElementById('close-shortcut-modal-btn');

function getLang() {
  return resolveLanguage(settings.language);
}

function t(key, vars) {
  return createTranslator(getLang())(key, vars);
}

function getPresetDisplayName(preset) {
  const dict = t('presets');
  return (dict && dict[preset.id]) || preset.name;
}

function showToast(message) {
  statusToast.textContent = message;
  statusToast.classList.add('is-visible');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    statusToast.classList.remove('is-visible');
  }, 2400);
}

function getGreeting(hour) {
  if (hour < 6) return t('greetingNight');
  if (hour < 11) return t('greetingMorning');
  if (hour < 14) return t('greetingNoon');
  if (hour < 18) return t('greetingAfternoon');
  return t('greetingEvening');
}

function updateClock() {
  const now = new Date();
  const lang = getLang();
  const locale = lang === 'zh-CN' ? 'zh-CN' : 'en-US';
  const timeFmt = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    second: settings.showSeconds ? '2-digit' : undefined,
    hour12: !settings.use24Hour
  });
  const dateFmt = new Intl.DateTimeFormat(locale, {
    month: lang === 'zh-CN' ? 'long' : 'short',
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

function populateSearchEngines() {
  const engineNames = t('engines');
  const current = settings.searchEngine;
  searchEngineSelect.replaceChildren();
  for (const engine of SEARCH_ENGINES) {
    const option = document.createElement('option');
    option.value = engine.id;
    option.textContent = (engineNames && engineNames[engine.id]) || engine.name;
    searchEngineSelect.appendChild(option);
  }
  searchEngineSelect.value = current;
}

function applyLocalizedCopy() {
  const lang = getLang();
  document.title = t('pageTitle');

  langToggleBtn.setAttribute('aria-label', t('langToggleAria'));
  langToggleText.textContent = t('langShort');
  openSettingsText.textContent = t('customizeBtn');
  motionToggleBtn.title = t('motionTitle');

  searchEngineLabel.textContent = t('searchEngineAria');
  searchInputLabel.textContent = t('searchInputAria');
  searchInput.placeholder = t('searchPlaceholder');
  searchSubmitBtn.setAttribute('aria-label', t('searchSubmitAria'));

  focusTagLabel.textContent = t('focusTag');
  focusNoteLabel.textContent = t('focusAria');
  focusNoteInput.placeholder = t('focusPlaceholder');

  drawerTitle.textContent = t('drawerTitle');
  drawerSubtitle.textContent = t('drawerSubtitle');
  closeSettingsBtn.setAttribute('aria-label', t('drawerCloseAria'));

  headingLanguage.textContent = t('languageSection');
  languageRadiogroup.setAttribute('aria-label', t('languageSection'));
  document.getElementById('lang-auto').textContent = t('langAuto');
  document.getElementById('lang-en').textContent = t('langEn');
  document.getElementById('lang-zh').textContent = t('langZh');
  const detectedLabel = resolveLanguage('auto') === 'zh-CN' ? '简体中文' : 'English';
  browserLangHint.textContent = t('browserLangHint', { lang: detectedLabel });

  headingAppearance.textContent = t('appearanceSection');
  schemeRadiogroup.setAttribute('aria-label', t('appearanceSection'));
  schemeSystemBtn.textContent = t('schemeSystem');
  schemeLightBtn.textContent = t('schemeLight');
  schemeDarkBtn.textContent = t('schemeDark');

  headingPresets.textContent = t('presetsSection');
  headingCustomWallpaper.textContent = t('customWallpaperSection');
  uploadImageText.textContent = t('uploadImage');
  clearWallpaperBtn.textContent = t('clearWallpaper');
  wallpaperHintText.textContent = t('wallpaperHint');

  headingGlass.textContent = t('glassSection');
  blurLabel.textContent = t('blurLabel');
  opacityLabel.textContent = t('opacityLabel');
  dimLabel.textContent = t('dimLabel');

  headingWidgets.textContent = t('widgetsSection');
  labelToggleMotion.textContent = t('toggleMotion');
  labelToggle24h.textContent = t('toggle24h');
  labelToggleSeconds.textContent = t('toggleSeconds');
  labelToggleGreeting.textContent = t('toggleGreeting');
  labelToggleSearch.textContent = t('toggleSearch');
  labelToggleShortcuts.textContent = t('toggleShortcuts');
  labelToggleFocus.textContent = t('toggleFocus');

  headingConfig.textContent = t('configSection');
  exportConfigBtn.textContent = t('exportConfig');
  importConfigLabel.textContent = t('importConfig');
  resetConfigBtn.textContent = t('resetConfig');

  closeShortcutModalBtn.setAttribute('aria-label', t('modalCloseAria'));
  shortcutTitleLabel.textContent = t('fieldName');
  shortcutTitleInput.placeholder = t('fieldNamePlaceholder');
  shortcutUrlLabel.textContent = t('fieldUrl');
  shortcutUrlInput.placeholder = t('fieldUrlPlaceholder');
  shortcutUrlError.textContent = t('fieldUrlError');
  deleteShortcutBtn.textContent = t('deleteBtn');
  cancelShortcutBtn.textContent = t('cancelBtn');
  saveShortcutBtn.textContent = t('saveBtn');

  shortcutsSection.setAttribute('aria-label', t('toggleShortcuts'));
  searchSection.setAttribute('aria-label', t('searchSubmitAria'));
  focusSection.setAttribute('aria-label', t('focusTag'));
  document.documentElement.lang = lang;
}

function renderPresets() {
  const darkMode = isDarkEffective();
  presetGrid.replaceChildren();

  for (const preset of WALLPAPER_PRESETS) {
    const palette = darkMode ? preset.dark : preset.light;
    const displayName = getPresetDisplayName(preset);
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
    nameEl.textContent = displayName;

    const subEl = document.createElement('span');
    subEl.className = 'preset-sub';
    subEl.textContent = getLang() === 'zh-CN' ? preset.subtitle : preset.name;

    meta.append(nameEl, subEl);
    btn.append(swatch, meta);

    btn.addEventListener('click', async () => {
      await updateAndApply({ presetId: preset.id, customWallpaper: '' });
      showToast(t('toastPreset', { name: displayName }));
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
    editBtn.setAttribute('aria-label', t('editShortcutAria', { title: item.title }));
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
  addBtn.setAttribute('aria-label', t('addShortcutAria'));

  const plusIcon = document.createElement('span');
  plusIcon.className = 'shortcut-add-icon';
  plusIcon.setAttribute('aria-hidden', 'true');
  plusIcon.textContent = '+';

  const addLabel = document.createElement('span');
  addLabel.className = 'shortcut-title';
  addLabel.textContent = t('addShortcut');

  addBtn.append(plusIcon, addLabel);
  addBtn.addEventListener('click', () => openShortcutModal(null));
  shortcutsGrid.appendChild(addBtn);
}

function renderSettingsUI() {
  applyLocalizedCopy();
  populateSearchEngines();

  const activePreset = getPresetById(settings.presetId);
  activePresetLabel.textContent = settings.customWallpaper
    ? t('customWallpaperLabel')
    : getPresetDisplayName(activePreset);

  // Motion button (label changes dynamically; no aria-pressed to avoid AT confusion)
  const paused = !settings.motionEnabled;
  wallpaperEl.dataset.motion = paused ? 'paused' : 'running';
  motionToggleBtn.dataset.paused = String(paused);
  motionToggleBtn.setAttribute('aria-label', paused ? t('motionPlayAria') : t('motionPauseAria'));
  motionToggleText.textContent = paused ? t('motionPaused') : t('motionRunning');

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

  // Language buttons
  for (const btn of langButtons) {
    btn.setAttribute('aria-checked', String(btn.dataset.lang === settings.language));
  }

  // Scheme buttons
  for (const btn of schemeButtons) {
    btn.setAttribute('aria-checked', String(btn.dataset.scheme === settings.colorScheme));
  }
  const sysLabel = systemDarkMedia.matches ? t('modeDark') : t('modeLight');
  systemSchemeHint.textContent = t('systemSchemeHint', { mode: sysLabel });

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
  syncLanguagePreference(settings.language);
  applyPresetVariables(document.documentElement, settings);
  renderSettingsUI();
}

async function updateAndApply(patch) {
  settings = await saveSettings(patch);
  applyAll();
}

function handleSearchSubmit() {
  const query = searchInput.value.trim();
  if (!query) return;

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
    shortcutModalTitle.textContent = t('modalEditTitle');
    shortcutTitleInput.value = shortcut.title;
    shortcutUrlInput.value = shortcut.url;
    deleteShortcutBtn.hidden = false;
  } else {
    editingShortcutId = null;
    shortcutModalTitle.textContent = t('modalAddTitle');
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
  // Quick language toggle in topbar
  langToggleBtn.addEventListener('click', async () => {
    const nextLang = getLang() === 'zh-CN' ? 'en' : 'zh-CN';
    await updateAndApply({ language: nextLang });
    showToast(t('toastLanguage'));
  });

  // Language selector inside settings drawer
  for (const btn of langButtons) {
    btn.addEventListener('click', async () => {
      await updateAndApply({ language: btn.dataset.lang });
      showToast(t('toastLanguage'));
    });
  }

  // Motion quick toggle
  motionToggleBtn.addEventListener('click', async () => {
    await updateAndApply({ motionEnabled: !settings.motionEnabled });
    showToast(settings.motionEnabled ? t('toastMotionOn') : t('toastMotionOff'));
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
      showToast(t('toastWallpaperSet'));
    } catch (error) {
      console.error('Failed to process wallpaper image:', error);
      showToast(t('toastWallpaperFail'));
    }
  });

  clearWallpaperBtn.addEventListener('click', async () => {
    await updateAndApply({ customWallpaper: '' });
    showToast(t('toastWallpaperClear'));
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
    showToast(editingShortcutId ? t('toastShortcutUpdated') : t('toastShortcutAdded'));
  });

  deleteShortcutBtn.addEventListener('click', async () => {
    if (!editingShortcutId) return;
    const nextShortcuts = settings.shortcuts.filter((s) => s.id !== editingShortcutId);
    await updateAndApply({ shortcuts: nextShortcuts });
    shortcutDialog.close();
    showToast(t('toastShortcutDeleted'));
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
    showToast(t('toastExported'));
  });

  importConfigInput.addEventListener('change', async () => {
    const file = importConfigInput.files?.[0];
    importConfigInput.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const merged = mergeWithDefaults(parsed);
      settings = await saveSettings(merged);
      applyAll();
      showToast(t('toastImported'));
    } catch {
      showToast(t('toastImportError'));
    }
  });

  resetConfigBtn.addEventListener('click', async () => {
    const resetState = {
      ...DEFAULT_SETTINGS,
      language: settings.language,
      shortcuts: getDefaultShortcuts(settings.language)
    };
    settings = await saveSettings(resetState);
    applyAll();
    showToast(t('toastReset'));
  });

  // Cross-tab / Popup live sync via chrome.storage.onChanged
  globalThis.chrome?.storage?.onChanged?.addListener((changes, areaName) => {
    if (areaName !== 'local' || !changes[STORAGE_KEY]) return;
    settings = mergeWithDefaults(changes[STORAGE_KEY].newValue);
    applyAll();
  });
}

async function init() {
  settings = await loadSettings();
  applyAll();
  bindEvents();
  setInterval(updateClock, 1000);
}

init();
