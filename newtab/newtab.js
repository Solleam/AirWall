import { MAX_BOOKMARK_IMPORT, mergeBookmarkCandidates, readBookmarksBarItems } from '../shared/bookmarks-import.js';
import { applyShortcutFavicon, clearFaviconCache } from '../shared/favicon.js';
import { createTranslator, resolveLanguage } from '../shared/i18n.js';
import {
  DEFAULT_SETTINGS,
  SEARCH_ENGINES,
  STORAGE_KEY,
  WALLPAPER_PRESETS,
  applyPresetVariables,
  getDefaultShortcuts,
  loadSettings,
  mergeWithDefaults,
  sanitizeUrl,
  saveSettings,
  syncColorSchemePreference,
  syncLanguagePreference
} from '../shared/presets.js';

let settings = mergeWithDefaults(null);
let editingShortcutId = null;
let onboardingStep = 1;
let toastTimer = null;

const systemDarkMedia = window.matchMedia('(prefers-color-scheme: dark)');
const reducedMotionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
let activeDrag = null;
let suppressNextCardClick = false;

// DOM refs
const wallpaperEl = document.getElementById('wallpaper');
const customWallpaperImg = document.getElementById('custom-wallpaper-img');
const openHubText = document.getElementById('open-hub-text');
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
const addShortcutInlineBtn = document.getElementById('add-shortcut-inline-btn');
const addShortcutInlineLabel = document.getElementById('add-shortcut-inline-label');
const shortcutsLiveStatus = document.getElementById('shortcuts-live-status');

const onboardingCard = document.getElementById('onboarding-card');
const onboardingBadge = document.getElementById('onboarding-badge');
const onboardingTitle = document.getElementById('onboarding-title');
const onboardingDesc = document.getElementById('onboarding-desc');
const onboardingAddBtn = document.getElementById('onboarding-add-btn');
const onboardingBookmarksBtn = document.getElementById('onboarding-bookmarks-btn');
const onboardingPrevBtn = document.getElementById('onboarding-prev-btn');
const onboardingNextBtn = document.getElementById('onboarding-next-btn');
const onboardingDismissBtn = document.getElementById('onboarding-dismiss-btn');
const onboardingCloseBtn = document.getElementById('onboarding-close-btn');
const onboardingBottomPointer = document.getElementById('onboarding-bottom-pointer');

const focusSection = document.getElementById('focus-section');
const focusTagLabel = document.getElementById('focus-tag-label');
const focusNoteLabel = document.getElementById('focus-note-label');
const focusNoteInput = document.getElementById('focus-note-input');
const statusToast = document.getElementById('status-toast');

// Settings controls
const drawerTitle = document.getElementById('drawer-title');
const drawerSubtitle = document.getElementById('drawer-subtitle');
const headingSystem = document.getElementById('heading-system');
const languageRadiogroup = document.getElementById('language-radiogroup');
const langButtons = document.querySelectorAll('[data-lang]');
const headingAppearance = document.getElementById('heading-appearance');
const schemeRadiogroup = document.getElementById('scheme-radiogroup');
const schemeButtons = document.querySelectorAll('[data-scheme]');
const schemeSystemBtn = document.getElementById('scheme-system');
const schemeLightBtn = document.getElementById('scheme-light');
const schemeDarkBtn = document.getElementById('scheme-dark');
const systemSchemeHint = document.getElementById('system-scheme-hint');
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
const labelDrawerAddShortcut = document.getElementById('label-drawer-add-shortcut');
const drawerAddShortcutBtn = document.getElementById('drawer-add-shortcut-btn');

const toggleMotion = document.getElementById('toggle-motion');
const toggle24h = document.getElementById('toggle-24h');
const toggleSeconds = document.getElementById('toggle-seconds');
const toggleGreeting = document.getElementById('toggle-greeting');
const toggleSearch = document.getElementById('toggle-search');
const toggleShortcuts = document.getElementById('toggle-shortcuts');
const toggleFocus = document.getElementById('toggle-focus');

const headingConfig = document.getElementById('heading-config');
const importBookmarksBtn = document.getElementById('import-bookmarks-btn');
const refreshFaviconsBtn = document.getElementById('refresh-favicons-btn');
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

function renderOnboardingCard() {
  if (!onboardingCard) return;
  const isStep2 = onboardingStep === 2;
  onboardingCard.dataset.step = String(onboardingStep);
  onboardingBadge.textContent = t(isStep2 ? 'onboardingBadge2' : 'onboardingBadge1');
  onboardingTitle.textContent = t(isStep2 ? 'onboardingTitle2' : 'onboardingTitle1');
  onboardingDesc.textContent = t(isStep2 ? 'onboardingDesc2' : 'onboardingDesc1');
  onboardingAddBtn.textContent = t('onboardingAddBtn');
  onboardingBookmarksBtn.textContent = t('onboardingBookmarksBtn');
  onboardingPrevBtn.textContent = t('onboardingPrevBtn');
  onboardingNextBtn.textContent = t('onboardingNextBtn');
  onboardingDismissBtn.textContent = t('onboardingFinishBtn');
  onboardingCloseBtn.setAttribute('aria-label', t('onboardingCloseAria'));

  onboardingAddBtn.hidden = isStep2;
  onboardingBookmarksBtn.hidden = isStep2;
  onboardingNextBtn.hidden = isStep2;
  onboardingPrevBtn.hidden = !isStep2;
  onboardingDismissBtn.hidden = !isStep2;
  onboardingBottomPointer.hidden = !isStep2;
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

  openHubText.textContent = t('hubBtn');
  openSettingsText.textContent = t('customizeBtn');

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

  headingAppearance.textContent = t('sectionVisuals');
  schemeRadiogroup.setAttribute('aria-label', t('appearanceSection'));
  schemeSystemBtn.textContent = t('schemeSystem');
  schemeLightBtn.textContent = t('schemeLight');
  schemeDarkBtn.textContent = t('schemeDark');

  headingCustomWallpaper.textContent = t('customWallpaperSection');
  uploadImageText.textContent = t('uploadImage');
  clearWallpaperBtn.textContent = t('clearWallpaper');
  wallpaperHintText.textContent = t('wallpaperHint');

  headingGlass.textContent = t('sectionGlass');
  blurLabel.textContent = t('blurLabel');
  opacityLabel.textContent = t('opacityLabel');
  dimLabel.textContent = t('dimLabel');

  headingWidgets.textContent = t('sectionWidgets');
  labelToggleMotion.textContent = t('toggleMotion');
  labelToggle24h.textContent = t('toggle24h');
  labelToggleSeconds.textContent = t('toggleSeconds');
  labelToggleGreeting.textContent = t('toggleGreeting');
  labelToggleSearch.textContent = t('toggleSearch');
  labelToggleShortcuts.textContent = t('toggleShortcuts');
  labelToggleFocus.textContent = t('toggleFocus');
  addShortcutInlineBtn.setAttribute('aria-label', t('addShortcutAria'));
  addShortcutInlineLabel.textContent = t('addShortcut');
  labelDrawerAddShortcut.textContent = t('modalAddTitle');

  headingSystem.textContent = t('sectionSystem');
  languageRadiogroup.setAttribute('aria-label', t('languageSection'));
  document.getElementById('lang-auto').textContent = t('langAuto');
  document.getElementById('lang-en').textContent = t('langEn');
  document.getElementById('lang-zh').textContent = t('langZh');

  headingConfig.textContent = t('advancedBackup');
  importBookmarksBtn.textContent = t('importBookmarks');
  refreshFaviconsBtn.textContent = t('refreshFavicons');
  exportConfigBtn.textContent = t('exportConfig');
  importConfigLabel.textContent = t('importConfig');
  resetConfigBtn.textContent = t('resetConfig');

  renderOnboardingCard();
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

function getShortcutCards() {
  return [...shortcutsGrid.querySelectorAll('.shortcut-card')];
}

function shortcutsMatchDom() {
  const cards = getShortcutCards();
  if (cards.length !== settings.shortcuts.length) return false;
  return cards.every((card, idx) => {
    const item = settings.shortcuts[idx];
    const titleEl = card.querySelector('.shortcut-title');
    return (
      card.dataset.shortcutId === item.id &&
      card.getAttribute('href') === item.url &&
      titleEl?.textContent === item.title
    );
  });
}

function moveNodeBefore(parent, node, referenceNode) {
  if (typeof parent.moveBefore === 'function') {
    try {
      parent.moveBefore(node, referenceNode);
      return;
    } catch {
      // Fall back to insertBefore if moveBefore rejects.
    }
  }
  parent.insertBefore(node, referenceNode);
}

function captureCardRects(cards, excludeCard = null) {
  const map = new Map();
  for (const card of cards) {
    if (card === excludeCard) continue;
    card.getAnimations().forEach((anim) => anim.finish());
    map.set(card, card.getBoundingClientRect());
  }
  return map;
}

function playFlipForCards(beforeRects) {
  if (reducedMotionMedia.matches) return;
  for (const [card, oldRect] of beforeRects.entries()) {
    const newRect = card.getBoundingClientRect();
    const dx = oldRect.left - newRect.left;
    const dy = oldRect.top - newRect.top;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
    card.animate(
      [
        { translate: `${dx}px ${dy}px` },
        { translate: '0px 0px' }
      ],
      {
        duration: 210,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)'
      }
    );
  }
}

async function persistDomShortcutOrder(announceToast = true) {
  const byId = new Map(settings.shortcuts.map((item) => [item.id, item]));
  const nextShortcuts = getShortcutCards()
    .map((card) => byId.get(card.dataset.shortcutId))
    .filter(Boolean);

  if (nextShortcuts.length !== settings.shortcuts.length) return;
  const changed = nextShortcuts.some((item, idx) => item.id !== settings.shortcuts[idx]?.id);
  if (!changed) return;

  settings = await saveSettings({ shortcuts: nextShortcuts });
  if (announceToast) showToast(t('toastShortcutsReordered'));
}

function renderShortcuts() {
  if (activeDrag) return;
  shortcutsSection.classList.toggle('is-empty', settings.shortcuts.length === 0);
  if (shortcutsMatchDom()) {
    const cards = getShortcutCards();
    cards.forEach((card, idx) => {
      const editBtn = card.querySelector('.shortcut-edit-btn');
      const item = settings.shortcuts[idx];
      if (editBtn && item) {
        editBtn.setAttribute('aria-label', t('editShortcutAria', { title: item.title }));
      }
    });
    return;
  }
  shortcutsGrid.replaceChildren();

  for (const item of settings.shortcuts) {
    const card = document.createElement('a');
    card.className = 'shortcut-card';
    card.dataset.shortcutId = item.id;
    card.href = item.url;
    card.rel = 'noopener noreferrer';
    card.draggable = false;

    const badge = document.createElement('span');
    badge.className = 'shortcut-badge';

    const letter = document.createElement('span');
    letter.className = 'shortcut-badge-letter';
    letter.textContent = Array.from(item.title.trim())[0]?.toUpperCase() || 'A';

    const faviconImg = document.createElement('img');
    faviconImg.className = 'shortcut-favicon';
    faviconImg.alt = '';
    faviconImg.width = 22;
    faviconImg.height = 22;
    faviconImg.draggable = false;

    badge.append(letter, faviconImg);
    applyShortcutFavicon(item.url, faviconImg, badge);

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
}

function renderSettingsUI() {
  applyLocalizedCopy();
  populateSearchEngines();

  wallpaperEl.dataset.motion = settings.motionEnabled ? 'running' : 'paused';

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
  onboardingCard.hidden = settings.onboardingDismissed;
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
  // Language selector inside settings drawer
  for (const btn of langButtons) {
    btn.addEventListener('click', async () => {
      await updateAndApply({ language: btn.dataset.lang });
      showToast(t('toastLanguage'));
    });
  }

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
      if (key === 'motionEnabled' && el.checked && reducedMotionMedia.matches) {
        showToast(t('toastMotionReduced'));
      }
    });
  }

  // Shortcut Modal handlers
  addShortcutInlineBtn.addEventListener('click', () => openShortcutModal(null));
  drawerAddShortcutBtn.addEventListener('click', () => {
    settingsDrawer.close();
    openShortcutModal(null);
  });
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

  // First-install onboarding guide & optional Bookmarks Bar import
  const dismissOnboarding = async () => {
    await updateAndApply({ onboardingDismissed: true });
  };

  const queryPermission = (method, perms) =>
    new Promise((resolve, reject) => {
      let settled = false;
      const done = (ok) => {
        if (settled) return;
        settled = true;
        const err = globalThis.chrome?.runtime?.lastError;
        if (err) reject(new Error(err.message || 'Permission call failed'));
        else resolve(Boolean(ok));
      };
      try {
        const maybe = method.call(chrome.permissions, perms, done);
        if (maybe && typeof maybe.then === 'function') {
          maybe.then(done, (err) => {
            if (!settled) {
              settled = true;
              reject(err);
            }
          });
        }
      } catch (err) {
        reject(err);
      }
    });

  const ensureBookmarksPermission = async () => {
    const api = globalThis.chrome?.permissions;
    if (!api?.request) return true;
    if (api.contains) {
      const already = await queryPermission(api.contains, { permissions: ['bookmarks'] }).catch(() => false);
      if (already) return true;
    }
    return queryPermission(api.request, { permissions: ['bookmarks'] });
  };

  const readBookmarksWithFallback = async () => {
    let candidates = await readBookmarksBarItems();
    if (Array.isArray(candidates)) return candidates;

    if (globalThis.chrome?.runtime?.sendMessage) {
      const res = await new Promise((resolve) => {
        try {
          chrome.runtime.sendMessage({ type: 'airwall-read-bookmarks' }, (reply) => {
            resolve(globalThis.chrome?.runtime?.lastError ? null : reply);
          });
        } catch {
          resolve(null);
        }
      });
      if (res?.ok && Array.isArray(res.items)) return res.items;
    }
    return null;
  };

  const handleImportBookmarks = async (triggerBtn = null, fromOnboarding = false) => {
    if (triggerBtn) triggerBtn.disabled = true;
    try {
      const granted = await ensureBookmarksPermission();
      if (!granted) {
        showToast(t('toastBookmarksDenied'));
        return;
      }

      const candidates = await readBookmarksWithFallback();
      if (!Array.isArray(candidates)) {
        showToast(t('toastBookmarksError'));
        return;
      }

      const maxCap = Math.max(MAX_BOOKMARK_IMPORT, settings.shortcuts.length + 8);
      const { shortcuts: merged, added } = mergeBookmarkCandidates(candidates, settings.shortcuts, maxCap);
      if (added > 0) {
        await updateAndApply({ shortcuts: merged });
        if (fromOnboarding && onboardingStep === 1) {
          onboardingStep = 2;
          renderOnboardingCard();
        }
        showToast(t('toastBookmarksImported', { count: added }));
      } else if (candidates.length > 0) {
        if (fromOnboarding && onboardingStep === 1) {
          onboardingStep = 2;
          renderOnboardingCard();
        }
        showToast(t('toastBookmarksAlreadySynced'));
      } else {
        showToast(t('toastBookmarksEmpty'));
      }
    } catch (error) {
      console.warn('AirWall bookmark import failed:', error);
      showToast(t('toastBookmarksError'));
    } finally {
      if (triggerBtn) triggerBtn.disabled = false;
    }
  };

  onboardingAddBtn.addEventListener('click', () => openShortcutModal(null));
  onboardingBookmarksBtn.addEventListener('click', () => handleImportBookmarks(onboardingBookmarksBtn, true));
  onboardingNextBtn.addEventListener('click', () => {
    onboardingStep = 2;
    renderOnboardingCard();
  });
  onboardingPrevBtn.addEventListener('click', () => {
    onboardingStep = 1;
    renderOnboardingCard();
  });
  onboardingDismissBtn.addEventListener('click', dismissOnboarding);
  onboardingCloseBtn.addEventListener('click', dismissOnboarding);
  importBookmarksBtn.addEventListener('click', () => handleImportBookmarks(importBookmarksBtn, false));

  // Refresh shortcut favicons manually
  refreshFaviconsBtn.addEventListener('click', async () => {
    await clearFaviconCache();
    const cards = getShortcutCards();
    cards.forEach((card, idx) => {
      const item = settings.shortcuts[idx];
      const badge = card.querySelector('.shortcut-badge');
      const img = card.querySelector('.shortcut-favicon');
      if (item && badge && img) {
        applyShortcutFavicon(item.url, img, badge, true);
      }
    });
    showToast(t('toastFaviconsRefreshed'));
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
      onboardingDismissed: true,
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

  setupShortcutReordering();
}

function setupShortcutReordering() {
  const DRAG_THRESHOLD_PX = 6;

  function findDropTarget(cards, draggedCard, clientX, clientY) {
    const gridRect = shortcutsGrid.getBoundingClientRect();
    let bestCard = null;
    let bestDist = Infinity;

    for (const card of cards) {
      if (card === draggedCard) continue;
      const left = gridRect.left + card.offsetLeft;
      const top = gridRect.top + card.offsetTop;
      const right = left + card.offsetWidth;
      const bottom = top + card.offsetHeight;

      if (clientX >= left && clientX <= right && clientY >= top && clientY <= bottom) {
        return card;
      }

      const cx = (left + right) / 2;
      const cy = (top + bottom) / 2;
      const dist = Math.hypot(clientX - cx, clientY - cy);
      if (dist < bestDist) {
        bestDist = dist;
        bestCard = card;
      }
    }

    // Also allow dropping smoothly when dragging past edges of the grid
    if (bestCard) {
      const outOfBounds =
        clientX < gridRect.left ||
        clientX > gridRect.right ||
        clientY < gridRect.top ||
        clientY > gridRect.bottom;
      if (outOfBounds && bestDist < 180) return bestCard;
    }
    return null;
  }

  function updateDragTranslation(state, clientX, clientY) {
    const tx = clientX - state.startX + (state.startOffsetLeft - state.card.offsetLeft);
    const ty = clientY - state.startY + (state.startOffsetTop - state.card.offsetTop);
    state.tx = tx;
    state.ty = ty;
    state.card.style.translate = `${tx.toFixed(1)}px ${ty.toFixed(1)}px`;
  }

  function swapCardToward(state, targetCard) {
    const cards = getShortcutCards();
    const fromIdx = cards.indexOf(state.card);
    const toIdx = cards.indexOf(targetCard);
    if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return;

    const beforeRects = captureCardRects(cards, state.card);
    const referenceNode = fromIdx < toIdx ? targetCard.nextElementSibling : targetCard;
    state.isMovingDom = true;
    moveNodeBefore(shortcutsGrid, state.card, referenceNode);
    if (!state.card.hasPointerCapture?.(state.pointerId)) {
      try {
        state.card.setPointerCapture(state.pointerId);
      } catch {
        // Ignore if pointer is no longer active.
      }
    }
    state.isMovingDom = false;
    playFlipForCards(beforeRects);
  }

  function finishDrag(cancelled = false) {
    const state = activeDrag;
    if (!state) return;
    activeDrag = null;

    document.body.classList.remove('is-dragging-shortcut');

    if (cancelled && state.didDrag) {
      const cards = getShortcutCards();
      const beforeRects = captureCardRects(cards, state.card);
      const nonDragged = cards.filter((c) => c !== state.card);
      const refNode = nonDragged[state.initialIndex] || null;
      moveNodeBefore(shortcutsGrid, state.card, refNode);
      playFlipForCards(beforeRects);
      showToast(t('toastReorderCancelled'));
    }

    const fromX = state.tx || 0;
    const fromY = state.ty || 0;
    const wasDragging = state.didDrag;
    state.card.classList.remove('is-dragging');
    state.card.style.translate = '';

    if (wasDragging) {
      suppressNextCardClick = true;
      setTimeout(() => {
        suppressNextCardClick = false;
      }, 60);

      if (!reducedMotionMedia.matches && (Math.abs(fromX) > 1 || Math.abs(fromY) > 1)) {
        state.card.animate(
          [
            { translate: `${fromX.toFixed(1)}px ${fromY.toFixed(1)}px`, scale: '1.04' },
            { translate: '0px 0px', scale: '1' }
          ],
          { duration: 200, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );
      }

      if (!cancelled) {
        persistDomShortcutOrder(true);
      }
    }
  }

  shortcutsGrid.addEventListener('dragstart', (event) => {
    if (event.target.closest('.shortcut-card')) {
      event.preventDefault();
    }
  });

  shortcutsGrid.addEventListener('click', (event) => {
    if (suppressNextCardClick && event.target.closest('.shortcut-card')) {
      event.preventDefault();
      event.stopPropagation();
      suppressNextCardClick = false;
    }
  }, true);

  shortcutsGrid.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || activeDrag) return;
    if (event.target.closest('.shortcut-edit-btn')) return;
    const card = event.target.closest('.shortcut-card');
    if (!card) return;

    card.getAnimations().forEach((anim) => anim.finish());
    const cards = getShortcutCards();
    activeDrag = {
      pointerId: event.pointerId,
      card,
      initialIndex: cards.indexOf(card),
      startX: event.clientX,
      startY: event.clientY,
      startOffsetLeft: card.offsetLeft,
      startOffsetTop: card.offsetTop,
      tx: 0,
      ty: 0,
      didDrag: false
    };

    try {
      card.setPointerCapture(event.pointerId);
    } catch {
      // Ignore capture errors on synthetic events.
    }
  });

  shortcutsGrid.addEventListener('pointermove', (event) => {
    if (!activeDrag || event.pointerId !== activeDrag.pointerId) return;
    const dx = event.clientX - activeDrag.startX;
    const dy = event.clientY - activeDrag.startY;

    if (!activeDrag.didDrag) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
      activeDrag.didDrag = true;
      activeDrag.card.classList.add('is-dragging');
      document.body.classList.add('is-dragging-shortcut');
    }

    const cards = getShortcutCards();
    const targetCard = findDropTarget(cards, activeDrag.card, event.clientX, event.clientY);
    if (targetCard) {
      swapCardToward(activeDrag, targetCard);
    }
    updateDragTranslation(activeDrag, event.clientX, event.clientY);
  });

  const endHandler = (event) => {
    if (!activeDrag || event.pointerId !== activeDrag.pointerId) return;
    finishDrag(event.type === 'pointercancel');
  };

  shortcutsGrid.addEventListener('pointerup', endHandler);
  shortcutsGrid.addEventListener('pointercancel', endHandler);
  shortcutsGrid.addEventListener('lostpointercapture', (event) => {
    if (!activeDrag || event.pointerId !== activeDrag.pointerId) return;
    if (activeDrag.isMovingDom) return;
    finishDrag(false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && activeDrag) {
      event.preventDefault();
      finishDrag(true);
    }
  });

  // Keyboard reordering: Alt + Arrow keys on a focused shortcut card
  shortcutsGrid.addEventListener('keydown', async (event) => {
    if (!event.altKey || activeDrag) return;
    const card = event.target.closest('.shortcut-card');
    if (!card || event.target.closest('.shortcut-edit-btn')) return;

    const cards = getShortcutCards();
    const idx = cards.indexOf(card);
    if (idx < 0) return;

    let step = 0;
    if (event.key === 'ArrowLeft') step = -1;
    else if (event.key === 'ArrowRight') step = 1;
    else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      const colGap = parseFloat(getComputedStyle(shortcutsGrid).columnGap) || 10;
      const cols = Math.max(1, Math.round(shortcutsGrid.clientWidth / (card.offsetWidth + colGap)));
      step = event.key === 'ArrowUp' ? -cols : cols;
    } else {
      return;
    }

    event.preventDefault();
    const nextIdx = Math.min(cards.length - 1, Math.max(0, idx + step));
    if (nextIdx === idx) return;

    const beforeRects = captureCardRects(cards);
    const targetCard = cards[nextIdx];
    const refNode = idx < nextIdx ? targetCard.nextElementSibling : targetCard;
    moveNodeBefore(shortcutsGrid, card, refNode);
    playFlipForCards(beforeRects);
    card.focus({ preventScroll: true });

    await persistDomShortcutOrder(false);
    if (shortcutsLiveStatus) {
      const title = card.querySelector('.shortcut-title')?.textContent || '';
      shortcutsLiveStatus.textContent = t('announceShortcutMoved', {
        title,
        pos: nextIdx + 1,
        total: cards.length
      });
    }
  });
}

async function init() {
  settings = await loadSettings();
  applyAll();
  bindEvents();
  setInterval(updateClock, 1000);
}

init();
