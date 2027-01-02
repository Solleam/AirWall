import { MAX_BOOKMARK_IMPORT, mergeBookmarkCandidates, readBookmarksBarItems } from '../shared/bookmarks-import.js';
import { extractDominantAccent } from '../shared/color-extract.js';
import { applyShortcutFavicon, clearFaviconCache } from '../shared/favicon.js';
import { createTranslator, resolveLanguage } from '../shared/i18n.js';
import { NOISE_STATE_KEY } from '../shared/noise-synth.js';
import { buildOmniSuggestions } from '../shared/omnibox.js';
import {
  ONLINE_WALLPAPER_CACHE_KEY,
  ensureWallpaperHostPermission,
  fetchAndCacheOnlineWallpaper,
  readOnlineWallpaperCache,
  resolveOnlineApiKey,
  shouldRotateOnlineWallpaper
} from '../shared/online-wallpaper.js';
import { computeRemainingSeconds, POMO_STATE_KEY, readPomoState } from '../shared/pomo-state.js';
import {
  DEFAULT_SETTINGS,
  SEARCH_ENGINES,
  STORAGE_KEY,
  WALLPAPER_PRESETS,
  applyPresetVariables,
  getDaylightPhase,
  getDefaultShortcuts,
  getDefaultWorkspaces,
  loadSettings,
  mergeWithDefaults,
  pullSyncedSettings,
  resolveEffectiveColorScheme,
  sanitizeUrl,
  saveSettings,
  syncColorSchemePreference,
  syncLanguagePreference
} from '../shared/presets.js';
import {
  ensureOptionalPermission,
  loadTabSessions,
  restoreTabSession,
  saveCurrentWindowSession,
  SESSIONS_KEY,
  writeTabSessions
} from '../shared/sessions.js';

let settings = mergeWithDefaults(null);
let editingShortcutId = null;
let onboardingStep = 1;
let toastTimer = null;
let liveSuggestions = [];
let activeSuggestionIdx = -1;
let suggestionTimer = null;
let omniRequestId = 0;
let pomoSnapshot = null;
let noiseSnapshot = null;
let savedSessions = [];
let onlineCache = null;
let onlineFetchBusy = false;
let onlineAutoRetryAt = 0;
let wallpaperUiTab = null;

const systemDarkMedia = window.matchMedia('(prefers-color-scheme: dark)');
const reducedMotionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
let activeDrag = null;
let suppressNextCardClick = false;

// DOM refs
const wallpaperEl = document.getElementById('wallpaper');
const customWallpaperImg = document.getElementById('custom-wallpaper-img');
const openHubText = document.getElementById('open-hub-text');
const liveStatusPill = document.getElementById('live-status-pill');
const liveStatusText = document.getElementById('live-status-text');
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
const engineTriggerBtn = document.getElementById('engine-trigger-btn');
const engineTriggerText = document.getElementById('engine-trigger-text');
const engineMenu = document.getElementById('engine-menu');
const searchSuggestionsEl = document.getElementById('search-suggestions');
const searchEngineLabel = document.getElementById('search-engine-label');
const searchInput = document.getElementById('search-input');
const searchInputLabel = document.getElementById('search-input-label');
const searchSubmitBtn = document.getElementById('search-submit-btn');

const shortcutsSection = document.getElementById('shortcuts-section');
const workspaceBar = document.getElementById('workspace-bar');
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
const pinnedNoteChip = document.getElementById('pinned-note-chip');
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
const schemeDaylightBtn = document.getElementById('scheme-daylight');
const systemSchemeHint = document.getElementById('system-scheme-hint');
const wallpaperModeButtons = document.querySelectorAll('[data-wp-mode]');
const wpModePresetBtn = document.getElementById('wp-mode-preset');
const wpModeLocalBtn = document.getElementById('wp-mode-local');
const wpModeOnlineBtn = document.getElementById('wp-mode-online');
const presetPanel = document.getElementById('preset-panel');
const localWallpaperPanel = document.getElementById('local-wallpaper-panel');
const presetGrid = document.getElementById('preset-grid');
const headingCustomWallpaper = document.getElementById('heading-custom-wallpaper');
const uploadImageText = document.getElementById('upload-image-text');
const wallpaperFileInput = document.getElementById('wallpaper-file-input');
const clearWallpaperBtn = document.getElementById('clear-wallpaper-btn');
const wallpaperGalleryWrap = document.getElementById('wallpaper-gallery-wrap');
const wallpaperGallery = document.getElementById('wallpaper-gallery');
const wallpaperGalleryHint = document.getElementById('wallpaper-gallery-hint');
const wallpaperRotationRow = document.getElementById('wallpaper-rotation-row');
const labelWallpaperRotation = document.getElementById('label-wallpaper-rotation');
const wallpaperRotationSelect = document.getElementById('wallpaper-rotation-select');
const autoAccentRow = document.getElementById('auto-accent-row');
const labelToggleAutoAccent = document.getElementById('label-toggle-auto-accent');
const toggleAutoAccent = document.getElementById('toggle-auto-accent');
const labelToggleOnlineWallpaper = document.getElementById('label-toggle-online-wallpaper');
const toggleOnlineWallpaper = document.getElementById('toggle-online-wallpaper');
const onlineActionRow = document.getElementById('online-action-row');
const onlineNextBtn = document.getElementById('online-next-btn');
const onlineSaveBtn = document.getElementById('online-save-btn');
const onlineWallpaperPanel = document.getElementById('online-wallpaper-panel');
const labelOnlineSource = document.getElementById('label-online-source');
const onlineSourceSelect = document.getElementById('online-source-select');
const onlineStyleRow = document.getElementById('online-style-row');
const labelOnlineStyle = document.getElementById('label-online-style');
const onlineStyleSelect = document.getElementById('online-style-select');
const onlineCategoriesBlock = document.getElementById('online-categories-block');
const labelOnlineCategories = document.getElementById('label-online-categories');
const onlineCatChips = document.querySelectorAll('[data-cat-idx]');
const onlinePurityBlock = document.getElementById('online-purity-block');
const labelOnlinePurity = document.getElementById('label-online-purity');
const onlinePurChips = document.querySelectorAll('[data-pur-idx]');
const onlineApikeyRow = document.getElementById('online-apikey-row');
const onlineApikeyInput = document.getElementById('online-apikey-input');
const onlineApikeyBtn = document.getElementById('online-apikey-btn');
const onlineCustomRow = document.getElementById('online-custom-row');
const onlineCustomInput = document.getElementById('online-custom-input');
const onlineApplyBtn = document.getElementById('online-apply-btn');
const labelOnlineInterval = document.getElementById('label-online-interval');
const onlineIntervalSelect = document.getElementById('online-interval-select');
const wallpaperBarEl = document.getElementById('wallpaper-bar');
const wallpaperCreditEl = document.getElementById('wallpaper-credit');
const quickSaveWallpaperBtn = document.getElementById('quick-save-wallpaper-btn');
const quickNextWallpaperBtn = document.getElementById('quick-next-wallpaper-btn');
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
const labelPreferredAi = document.getElementById('label-preferred-ai');
const preferredAiSelect = document.getElementById('preferred-ai-select');
const labelToggleSync = document.getElementById('label-toggle-sync');
const toggleSync = document.getElementById('toggle-sync');
const syncHintText = document.getElementById('sync-hint-text');
const saveTabsBtn = document.getElementById('save-tabs-btn');
const importBookmarksBtn = document.getElementById('import-bookmarks-btn');
const enableHistoryBtn = document.getElementById('enable-history-btn');
const refreshFaviconsBtn = document.getElementById('refresh-favicons-btn');
const exportConfigBtn = document.getElementById('export-config-btn');
const importConfigLabel = document.getElementById('import-config-label');
const importConfigInput = document.getElementById('import-config-input');
const resetConfigBtn = document.getElementById('reset-config-btn');
const savedSessionsWrap = document.getElementById('saved-sessions-wrap');
const headingSessions = document.getElementById('heading-sessions');
const savedSessionsList = document.getElementById('saved-sessions-list');
const headingFeedback = document.getElementById('heading-feedback');
const labelFeedbackIssue = document.getElementById('label-feedback-issue');
const labelFeedbackGithub = document.getElementById('label-feedback-github');
const labelFeedbackTgChannel = document.getElementById('label-feedback-tg-channel');
const labelFeedbackTgGroup = document.getElementById('label-feedback-tg-group');
const feedbackEmailBtn = document.getElementById('feedback-email-btn');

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
  const effective = resolveEffectiveColorScheme(settings.colorScheme);
  if (effective === 'dark') return true;
  if (effective === 'light') return false;
  return systemDarkMedia.matches;
}

function populateSearchEngines() {
  const engineNames = t('engines');
  const current = settings.searchEngine;
  searchEngineSelect.replaceChildren();
  engineMenu.replaceChildren();

  let activeLabel = 'Google';
  for (const engine of SEARCH_ENGINES) {
    const label = (engineNames && engineNames[engine.id]) || engine.name;
    const option = document.createElement('option');
    option.value = engine.id;
    option.textContent = label;
    searchEngineSelect.appendChild(option);

    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'engine-menu-item';
    item.setAttribute('role', 'option');
    item.setAttribute('aria-selected', String(engine.id === current));
    item.textContent = label;
    item.addEventListener('click', async () => {
      engineMenu.hidePopover?.();
      await updateAndApply({ searchEngine: engine.id });
    });
    engineMenu.appendChild(item);

    if (engine.id === current) activeLabel = label;
  }
  searchEngineSelect.value = current;
  engineTriggerText.textContent = activeLabel;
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
  schemeDaylightBtn.textContent = t('schemeDaylight');

  wpModePresetBtn.textContent = t('wallpaperModePreset');
  wpModeLocalBtn.textContent = t('wallpaperModeLocal');
  wpModeOnlineBtn.textContent = t('wallpaperModeOnline');
  quickSaveWallpaperBtn.setAttribute('aria-label', t('onlineSaveAria'));
  quickSaveWallpaperBtn.title = t('onlineSaveAria');
  quickNextWallpaperBtn.setAttribute('aria-label', t('quickNextWallpaperAria'));
  quickNextWallpaperBtn.title = t('quickNextWallpaperAria');
  headingCustomWallpaper.textContent = t('customWallpaperSection');
  uploadImageText.textContent = t('uploadImage');
  clearWallpaperBtn.textContent = t('clearWallpaper');
  wallpaperGalleryHint.textContent = t('wallpaperGalleryHint', { count: (settings.customWallpapers || []).length });
  labelWallpaperRotation.textContent = t('wallpaperRotationLabel');
  document.getElementById('opt-rot-manual').textContent = t('rotationManual');
  document.getElementById('opt-rot-each').textContent = t('rotationEachTab');
  document.getElementById('opt-rot-daily').textContent = t('rotationDaily');
  labelToggleAutoAccent.textContent = t('toggleAutoAccent');
  labelToggleOnlineWallpaper.textContent = t('toggleOnlineWallpaper');
  onlineNextBtn.textContent = t('onlineNextBtn');
  onlineSaveBtn.textContent = t('onlineSaveBtn');
  labelOnlineSource.textContent = t('onlineSourceLabel');
  const sourceLabelIds = [
    ['opt-source-bing', 'sourceBing'],
    ['opt-source-wallhaven', 'sourceWallhaven'],
    ['opt-source-360', 'source360'],
    ['opt-source-yandere', 'sourceYandere'],
    ['opt-source-konachan', 'sourceKonachan'],
    ['opt-source-wikimedia', 'sourceWikimedia'],
    ['opt-source-picsum', 'sourcePicsum'],
    ['opt-source-unsplash', 'sourceUnsplash'],
    ['opt-source-pexels', 'sourcePexels'],
    ['opt-source-pixabay', 'sourcePixabay']
  ];
  for (const [elId, key] of sourceLabelIds) {
    const optEl = document.getElementById(elId);
    if (optEl) optEl.textContent = t(key);
  }
  labelOnlineStyle.textContent = t('onlineStyleLabel');
  document.getElementById('opt-style-all').textContent = t('styleAll');
  document.getElementById('opt-style-anime').textContent = t('styleAnime');
  document.getElementById('opt-style-people').textContent = t('stylePeople');
  document.getElementById('opt-style-nature').textContent = t('styleNature');
  document.getElementById('opt-style-minimal').textContent = t('styleMinimal');
  document.getElementById('opt-style-arch').textContent = t('styleArchitecture');
  document.getElementById('opt-style-space').textContent = t('styleSpace');
  document.getElementById('opt-style-cyber').textContent = t('styleCyberpunk');
  document.getElementById('opt-style-custom').textContent = t('styleCustom');
  labelOnlineCategories.textContent = t('onlineCategoriesLabel');
  document.getElementById('chip-cat-general').textContent = t('catGeneral');
  document.getElementById('chip-cat-anime').textContent = t('catAnime');
  document.getElementById('chip-cat-people').textContent = t('catPeople');
  labelOnlinePurity.textContent = t('onlinePurityLabel');
  document.getElementById('chip-pur-sfw').textContent = t('puritySfw');
  document.getElementById('chip-pur-sketchy').textContent = t('puritySketchy');
  document.getElementById('chip-pur-nsfw').textContent = t('purityNsfw');
  onlineApikeyInput.placeholder = t('onlineApiKeyPlaceholder');
  onlineApikeyBtn.textContent = t('saveBtn');
  onlineCustomInput.placeholder = t('onlineCustomQueryPlaceholder');
  onlineApplyBtn.textContent = t('onlineApplyBtn');
  labelOnlineInterval.textContent = t('onlineIntervalLabel');
  document.getElementById('opt-int-tab').textContent = t('intervalTab');
  document.getElementById('opt-int-15m').textContent = t('interval15m');
  document.getElementById('opt-int-1h').textContent = t('interval1h');
  document.getElementById('opt-int-6h').textContent = t('interval6h');
  document.getElementById('opt-int-24h').textContent = t('interval24h');
  document.getElementById('opt-int-manual').textContent = t('intervalManual');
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
  labelPreferredAi.textContent = t('preferredAiLabel');
  labelToggleSync.textContent = t('toggleSync');
  syncHintText.textContent = t('syncHint');
  saveTabsBtn.textContent = t('saveTabsSessionBtn');
  importBookmarksBtn.textContent = t('importBookmarks');
  enableHistoryBtn.textContent = t('enableHistorySearch');
  refreshFaviconsBtn.textContent = t('refreshFavicons');
  exportConfigBtn.textContent = t('exportConfig');
  importConfigLabel.textContent = t('importConfig');
  resetConfigBtn.textContent = t('resetConfig');
  headingSessions.textContent = t('sessionsHeading');
  headingFeedback.textContent = t('headingFeedback');
  labelFeedbackIssue.textContent = t('feedbackIssueLink');
  labelFeedbackGithub.textContent = t('feedbackGithubLink');
  labelFeedbackTgChannel.textContent = t('feedbackTgChannelLink');
  labelFeedbackTgGroup.textContent = t('feedbackTgGroupLink');
  feedbackEmailBtn.textContent = t('feedbackEmailBtn');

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
    btn.setAttribute(
      'aria-pressed',
      String(settings.presetId === preset.id && !settings.customWallpaper && !settings.onlineWallpaperEnabled)
    );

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
      await updateAndApply({ presetId: preset.id, customWallpaper: '', onlineWallpaperEnabled: false });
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

function renderWorkspaces() {
  if (!workspaceBar) return;
  const list = settings.workspaces || [];
  const zh = getLang() === 'zh-CN';
  workspaceBar.replaceChildren();
  workspaceBar.hidden = list.length <= 1;
  for (const ws of list) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'workspace-pill';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(ws.id === settings.activeWorkspaceId));
    btn.textContent = zh ? ws.nameZh : ws.nameEn;
    btn.addEventListener('click', async () => {
      if (ws.id === settings.activeWorkspaceId) return;
      await updateAndApply({ activeWorkspaceId: ws.id, shortcuts: ws.shortcuts });
    });
    workspaceBar.appendChild(btn);
  }
}

function renderWallpaperGallery() {
  const gallery = settings.customWallpapers || [];
  const hasGallery = gallery.length > 0;
  wallpaperGalleryWrap.hidden = !hasGallery;
  wallpaperRotationRow.hidden = gallery.length <= 1;
  autoAccentRow.hidden = !settings.customWallpaper && !settings.onlineWallpaperEnabled;
  if (!hasGallery) return;

  wallpaperGallery.replaceChildren();
  gallery.forEach((src, idx) => {
    const item = document.createElement('div');
    item.className = 'wallpaper-thumb' + (src === settings.customWallpaper ? ' is-active' : '');

    const imgBtn = document.createElement('button');
    imgBtn.type = 'button';
    imgBtn.style.cssText = 'padding:0;border:0;width:100%;height:100%;background:none;cursor:pointer;';
    imgBtn.setAttribute('aria-label', `Wallpaper ${idx + 1}`);
    const img = document.createElement('img');
    img.src = src;
    img.alt = '';
    imgBtn.appendChild(img);
    imgBtn.addEventListener('click', async () => {
      const accent = settings.autoAccent ? await extractDominantAccent(src) : settings.customAccent;
      await updateAndApply({ customWallpaper: src, customAccent: accent, onlineWallpaperEnabled: false });
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'wallpaper-thumb-del';
    delBtn.textContent = '×';
    delBtn.setAttribute('aria-label', 'Delete wallpaper');
    delBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const nextGallery = gallery.filter((_, i) => i !== idx);
      const nextActive = settings.customWallpaper === src ? (nextGallery[0] || '') : settings.customWallpaper;
      const nextAccent = nextActive && settings.autoAccent ? await extractDominantAccent(nextActive) : null;
      await updateAndApply({
        customWallpapers: nextGallery,
        customWallpaper: nextActive,
        customAccent: nextAccent
      });
    });

    item.append(imgBtn, delBtn);
    wallpaperGallery.appendChild(item);
  });
}

function renderSavedSessions() {
  savedSessionsWrap.hidden = !savedSessions.length;
  savedSessionsList.replaceChildren();
  const zh = getLang() === 'zh-CN';
  for (const sess of savedSessions) {
    const row = document.createElement('div');
    row.className = 'session-row';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'session-restore-btn';
    btn.textContent = `${sess.name} (${sess.tabs?.length || 0}${zh ? ' 页' : ' tabs'})`;
    btn.addEventListener('click', async () => {
      const count = await restoreTabSession(sess);
      showToast(t('sessionRestoredToast', { count }));
    });

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'session-del-btn';
    del.textContent = '×';
    del.setAttribute('aria-label', 'Delete session');
    del.addEventListener('click', async () => {
      savedSessions = await writeTabSessions(savedSessions.filter((s) => s.id !== sess.id));
      renderSavedSessions();
    });

    row.append(btn, del);
    savedSessionsList.appendChild(row);
  }
}

function renderLivePill() {
  if (!liveStatusPill) return;
  const rem = pomoSnapshot ? computeRemainingSeconds(pomoSnapshot) : 0;
  const pomoActive = Boolean(pomoSnapshot?.running && rem > 0);
  const noiseActive = Boolean(noiseSnapshot?.playing);

  if (!pomoActive && !noiseActive) {
    liveStatusPill.hidden = true;
    return;
  }
  const parts = [];
  if (noiseActive) parts.push(t('livePillNoise'));
  if (pomoActive) {
    const mm = String(Math.floor(rem / 60)).padStart(2, '0');
    const ss = String(rem % 60).padStart(2, '0');
    parts.push(`${t('livePillFocus')} ${mm}:${ss}`);
  }
  liveStatusText.textContent = parts.join(' · ');
  liveStatusPill.href = pomoActive ? '../hub/hub.html?tool=pomodoro' : '../hub/hub.html?tool=noise';
  liveStatusPill.hidden = false;
}

async function refreshExternalStates() {
  try {
    pomoSnapshot = await readPomoState();
    if (globalThis.chrome?.storage?.local) {
      const res = await chrome.storage.local.get([NOISE_STATE_KEY, 'airwall_sticky_notes']);
      noiseSnapshot = res?.[NOISE_STATE_KEY] || null;
      const notes = Array.isArray(res?.airwall_sticky_notes) ? res.airwall_sticky_notes : [];
      const pinned = notes.find((n) => n.pinned && String(n.text || '').trim());
      if (pinned) {
        const snippet = String(pinned.text).split('\n')[0].trim().slice(0, 26);
        pinnedNoteChip.textContent = `${t('pinnedNotePrefix')}: ${snippet}`;
        pinnedNoteChip.hidden = false;
      } else {
        pinnedNoteChip.hidden = true;
      }
    } else {
      const rawNoise = localStorage.getItem(NOISE_STATE_KEY);
      noiseSnapshot = rawNoise ? JSON.parse(rawNoise) : null;
      const rawNotes = localStorage.getItem('airwall_sticky_notes');
      const notes = rawNotes ? JSON.parse(rawNotes) : [];
      const pinned = Array.isArray(notes) ? notes.find((n) => n.pinned && String(n.text || '').trim()) : null;
      if (pinned) {
        const snippet = String(pinned.text).split('\n')[0].trim().slice(0, 26);
        pinnedNoteChip.textContent = `${t('pinnedNotePrefix')}: ${snippet}`;
        pinnedNoteChip.hidden = false;
      } else {
        pinnedNoteChip.hidden = true;
      }
    }
    savedSessions = await loadTabSessions();
    renderSavedSessions();
    renderLivePill();
  } catch {
    // Ignore optional cross-feature read errors.
  }
}

function renderSettingsUI() {
  applyLocalizedCopy();
  populateSearchEngines();

  wallpaperEl.dataset.motion = settings.motionEnabled ? 'running' : 'paused';
  if (settings.colorScheme === 'daylight') {
    wallpaperEl.dataset.daylight = getDaylightPhase();
  } else {
    delete wallpaperEl.dataset.daylight;
  }

  // Active Wallpaper (Online Dynamic vs Local Custom vs Preset)
  const activeOnlineSrc = settings.onlineWallpaperEnabled ? (onlineCache?.dataUrl || onlineCache?.imageUrl || '') : '';
  const activeWallpaperSrc = activeOnlineSrc || settings.customWallpaper;

  if (activeWallpaperSrc) {
    customWallpaperImg.src = activeWallpaperSrc;
    wallpaperEl.dataset.hasCustom = 'true';
    const isDarkPhoto = settings.onlineWallpaperEnabled
      ? (onlineCache?.accent?.isDarkCenter ?? true)
      : (settings.customAccent?.isDarkCenter ?? true);
    wallpaperEl.dataset.photoTone = isDarkPhoto ? 'dark' : 'light';
    clearWallpaperBtn.hidden = !settings.customWallpaper;
  } else {
    customWallpaperImg.removeAttribute('src');
    wallpaperEl.dataset.hasCustom = 'false';
    delete wallpaperEl.dataset.photoTone;
    clearWallpaperBtn.hidden = true;
  }

  const galleryCount = (settings.customWallpapers || []).length;
  const showBottomBar = settings.onlineWallpaperEnabled || (Boolean(settings.customWallpaper) && galleryCount > 1);
  if (showBottomBar) {
    wallpaperCreditEl.textContent = settings.onlineWallpaperEnabled
      ? (onlineCache?.title || onlineCache?.credit || t('onlineNextBtn'))
      : `${galleryCount}/5`;
    wallpaperCreditEl.title = onlineCache?.credit || onlineCache?.title || '';
    wallpaperBarEl.hidden = false;
  } else {
    wallpaperBarEl.hidden = true;
  }

  const showSaveOnline = Boolean(settings.onlineWallpaperEnabled && activeOnlineSrc);
  quickSaveWallpaperBtn.hidden = !showSaveOnline;
  onlineSaveBtn.hidden = !showSaveOnline;
  // Wallpaper source tabs & panels
  const activeTab =
    wallpaperUiTab ||
    (settings.onlineWallpaperEnabled ? 'online' : settings.customWallpaper ? 'local' : 'preset');
  for (const btn of wallpaperModeButtons) {
    const selected = btn.dataset.wpMode === activeTab;
    btn.setAttribute('aria-selected', String(selected));
    btn.setAttribute('aria-checked', String(selected));
  }
  presetPanel.hidden = activeTab !== 'preset';
  localWallpaperPanel.hidden = activeTab !== 'local';
  onlineWallpaperPanel.hidden = activeTab !== 'online';

  // Online wallpaper controls
  const src = settings.onlineSource;
  const supportsStyle = ['wallhaven', '360', 'wikimedia', 'unsplash', 'pexels', 'pixabay'].includes(src);
  const supportsCustomStyleOpt = ['wallhaven', 'unsplash', 'pexels', 'pixabay'].includes(src);
  const supportsCategories = src === 'wallhaven';
  const supportsPurity = ['wallhaven', 'konachan', 'yandere'].includes(src);
  const requiresPersonalKey = ['unsplash', 'pexels', 'pixabay'].includes(src);
  const showApiKeyRow = requiresPersonalKey || (src === 'wallhaven' && (settings.onlinePurity || '111')[2] === '1');
  const supportsCustomRow = ['konachan', 'yandere'].includes(src) || (supportsCustomStyleOpt && settings.onlineStyle === 'custom');

  toggleOnlineWallpaper.checked = settings.onlineWallpaperEnabled;
  onlineActionRow.hidden = !settings.onlineWallpaperEnabled;
  onlineSourceSelect.value = src;
  onlineStyleRow.hidden = !supportsStyle;
  const optStyleCustom = document.getElementById('opt-style-custom');
  if (optStyleCustom) optStyleCustom.hidden = !supportsCustomStyleOpt;
  onlineStyleSelect.value = !supportsCustomStyleOpt && settings.onlineStyle === 'custom' ? 'all' : settings.onlineStyle;
  onlineCategoriesBlock.hidden = !supportsCategories;
  onlinePurityBlock.hidden = !supportsPurity;
  for (const chip of onlineCatChips) {
    const idx = Number(chip.dataset.catIdx);
    chip.setAttribute('aria-pressed', String((settings.onlineCategories || '111')[idx] === '1'));
  }
  for (const chip of onlinePurChips) {
    const idx = Number(chip.dataset.purIdx);
    chip.setAttribute('aria-pressed', String((settings.onlinePurity || '111')[idx] === '1'));
  }
  const keyPlaceholderMap = {
    wallhaven: 'onlineApiKeyPlaceholderWallhaven',
    unsplash: 'onlineApiKeyPlaceholderUnsplash',
    pexels: 'onlineApiKeyPlaceholderPexels',
    pixabay: 'onlineApiKeyPlaceholderPixabay'
  };
  onlineApikeyRow.hidden = !showApiKeyRow;
  onlineApikeyInput.placeholder = t(keyPlaceholderMap[src] || 'onlineApiKeyPlaceholder');
  if (document.activeElement !== onlineApikeyInput) {
    onlineApikeyInput.value = resolveOnlineApiKey(settings, src);
  }
  onlineCustomRow.hidden = !supportsCustomRow;
  if (document.activeElement !== onlineCustomInput) {
    onlineCustomInput.value = settings.onlineCustomQuery || '';
  }
  onlineIntervalSelect.value = settings.onlineInterval;

  // Language buttons
  for (const btn of langButtons) {
    btn.setAttribute('aria-checked', String(btn.dataset.lang === settings.language));
  }

  // Scheme buttons
  for (const btn of schemeButtons) {
    btn.setAttribute('aria-checked', String(btn.dataset.scheme === settings.colorScheme));
  }
  const sysLabel = systemDarkMedia.matches ? t('modeDark') : t('modeLight');
  systemSchemeHint.textContent = settings.colorScheme === 'daylight'
    ? t('daylightHint')
    : t('systemSchemeHint', { mode: sysLabel });

  // Wallpaper album, rotation, accent & sync controls
  wallpaperRotationSelect.value = settings.wallpaperRotation;
  toggleAutoAccent.checked = settings.autoAccent;
  preferredAiSelect.value = settings.preferredAiId;
  toggleSync.checked = settings.syncEnabled;
  renderWallpaperGallery();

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
  renderWorkspaces();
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

function hideSuggestions() {
  liveSuggestions = [];
  activeSuggestionIdx = -1;
  searchSuggestionsEl.replaceChildren();
  searchSuggestionsEl.hidden = true;
}

function renderSuggestions(items) {
  liveSuggestions = items;
  if (!items.length) {
    hideSuggestions();
    return;
  }
  if (activeSuggestionIdx >= items.length) activeSuggestionIdx = 0;

  searchSuggestionsEl.replaceChildren();
  items.forEach((item, idx) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'suggestion-row' + (idx === activeSuggestionIdx ? ' is-active' : '');
    row.setAttribute('role', 'option');

    const badge = document.createElement('span');
    badge.className = 'suggestion-badge';
    badge.textContent = item.badge;

    const meta = document.createElement('div');
    meta.className = 'suggestion-meta';
    const title = document.createElement('span');
    title.className = 'suggestion-title';
    title.textContent = item.title;
    const sub = document.createElement('span');
    sub.className = 'suggestion-sub';
    sub.textContent = item.subtitle;
    meta.append(title, sub);

    row.append(badge, meta);
    row.addEventListener('mousedown', (e) => {
      e.preventDefault();
      executeSuggestion(item);
    });
    searchSuggestionsEl.appendChild(row);
  });
  searchSuggestionsEl.hidden = false;
}

async function executeSuggestion(item) {
  if (!item) return;
  if (item.kind === 'calc') {
    try {
      await navigator.clipboard.writeText(item.value);
    } catch {
      // Clipboard may be restricted in headless contexts.
    }
    showToast(t('toastCalcCopied', { value: item.value }));
    searchInput.value = item.value;
    hideSuggestions();
    return;
  }
  if (item.kind === 'ai') {
    if (item.prompt) {
      try {
        await navigator.clipboard.writeText(item.prompt);
      } catch {
        // Ignore clipboard errors.
      }
      showToast(t('toastAiLaunched', { name: item.aiName }));
    }
    window.open(item.url, '_blank', 'noopener,noreferrer');
    hideSuggestions();
    return;
  }
  if (item.kind === 'engine') {
    await updateAndApply({ searchEngine: item.engineId });
    if (item.query) {
      const eng = SEARCH_ENGINES.find((e) => e.id === item.engineId) ?? SEARCH_ENGINES[0];
      window.location.assign(`${eng.url}${encodeURIComponent(item.query)}`);
    } else {
      searchInput.value = '';
      hideSuggestions();
    }
    return;
  }
  if (item.kind === 'hub') {
    const dest = item.toolId ? `../hub/hub.html?tool=${encodeURIComponent(item.toolId)}` : '../hub/hub.html';
    window.location.assign(dest);
    return;
  }
  if (item.kind === 'url' && item.url) {
    window.location.assign(item.url);
  }
}

async function handleSearchSubmit() {
  if (activeSuggestionIdx >= 0 && liveSuggestions[activeSuggestionIdx]) {
    await executeSuggestion(liveSuggestions[activeSuggestionIdx]);
    return;
  }
  const query = searchInput.value.trim();
  if (!query) return;

  if (query.startsWith('=') || /^ai(\s+|$)/i.test(query) || query.startsWith('@') || query.startsWith('/')) {
    const quick = await buildOmniSuggestions(query, { settings, lang: getLang() });
    if (quick[0] && quick[0].kind !== 'hint') {
      await executeSuggestion(quick[0]);
      return;
    }
  }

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

  // Position engine popover below trigger button
  engineMenu.addEventListener('beforetoggle', (event) => {
    if (event.newState === 'open') {
      const rect = engineTriggerBtn.getBoundingClientRect();
      engineMenu.style.left = `${rect.left}px`;
      engineMenu.style.top = `${rect.bottom + 8}px`;
      engineTriggerBtn.setAttribute('aria-expanded', 'true');
    } else {
      engineTriggerBtn.setAttribute('aria-expanded', 'false');
    }
  });

  // Search (IME-safe Enter submit + OmniBox live suggestions)
  searchEngineSelect.addEventListener('change', async () => {
    await updateAndApply({ searchEngine: searchEngineSelect.value });
  });

  searchInput.addEventListener('input', () => {
    if (suggestionTimer) clearTimeout(suggestionTimer);
    const val = searchInput.value;
    if (!val.trim()) {
      omniRequestId++;
      hideSuggestions();
      return;
    }
    const reqId = ++omniRequestId;
    suggestionTimer = setTimeout(async () => {
      const items = await buildOmniSuggestions(val, { settings, lang: getLang() });
      if (reqId !== omniRequestId) return;
      activeSuggestionIdx = val.trim().startsWith('=') ? 0 : -1;
      renderSuggestions(items);
    }, 65);
  });

  searchInput.addEventListener('blur', () => {
    setTimeout(hideSuggestions, 120);
  });

  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' && liveSuggestions.length) {
      event.preventDefault();
      activeSuggestionIdx = (activeSuggestionIdx + 1) % liveSuggestions.length;
      renderSuggestions(liveSuggestions);
      return;
    }
    if (event.key === 'ArrowUp' && liveSuggestions.length) {
      event.preventDefault();
      activeSuggestionIdx = (activeSuggestionIdx - 1 + liveSuggestions.length) % liveSuggestions.length;
      renderSuggestions(liveSuggestions);
      return;
    }
    if (event.key === 'Escape' && !searchSuggestionsEl.hidden) {
      event.preventDefault();
      hideSuggestions();
      return;
    }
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

  // '/' shortcut focuses search & Alt+1..3 switches workspaces when idle
  document.addEventListener('keydown', async (event) => {
    if (
      !settingsDrawer.open &&
      !shortcutDialog.open &&
      document.activeElement?.tagName !== 'INPUT' &&
      document.activeElement?.tagName !== 'TEXTAREA' &&
      document.activeElement?.tagName !== 'SELECT'
    ) {
      if (event.key === '/' && settings.showSearch) {
        event.preventDefault();
        searchInput.focus();
      } else if (event.altKey && ['1', '2', '3'].includes(event.key)) {
        const target = (settings.workspaces || [])[Number(event.key) - 1];
        if (target && target.id !== settings.activeWorkspaceId) {
          event.preventDefault();
          await updateAndApply({ activeWorkspaceId: target.id, shortcuts: target.shortcuts });
        }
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

  for (const btn of wallpaperModeButtons) {
    btn.addEventListener('click', () => {
      wallpaperUiTab = btn.dataset.wpMode;
      renderSettingsUI();
    });
  }

  // Custom wallpaper upload (multi-image gallery + auto accent extraction)
  wallpaperFileInput.addEventListener('change', async () => {
    const file = wallpaperFileInput.files?.[0];
    wallpaperFileInput.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      const nextGallery = [dataUrl, ...(settings.customWallpapers || []).filter((u) => u !== dataUrl)].slice(0, 5);
      const extracted = await extractDominantAccent(dataUrl);
      wallpaperUiTab = 'local';
      await updateAndApply({
        customWallpaper: dataUrl,
        customWallpapers: nextGallery,
        customAccent: extracted,
        onlineWallpaperEnabled: false
      });
      showToast(t('toastWallpaperSet'));
    } catch (error) {
      console.error('Failed to process wallpaper image:', error);
      showToast(t('toastWallpaperFail'));
    }
  });

  clearWallpaperBtn.addEventListener('click', async () => {
    await updateAndApply({ customWallpaper: '', customAccent: null });
    showToast(t('toastWallpaperClear'));
  });

  wallpaperRotationSelect.addEventListener('change', async () => {
    await updateAndApply({ wallpaperRotation: wallpaperRotationSelect.value });
  });

  toggleAutoAccent.addEventListener('change', async () => {
    const enabled = toggleAutoAccent.checked;
    const src = settings.onlineWallpaperEnabled ? onlineCache?.dataUrl : settings.customWallpaper;
    const accent = enabled && src ? await extractDominantAccent(src) : null;
    await updateAndApply({ autoAccent: enabled, customAccent: accent });
  });

  const refreshOnlineWallpaper = async (announce = true) => {
    if (onlineFetchBusy || !settings.onlineWallpaperEnabled) return false;
    onlineFetchBusy = true;
    onlineAutoRetryAt = 0;
    onlineNextBtn.disabled = true;
    quickNextWallpaperBtn.disabled = true;
    quickNextWallpaperBtn.classList.add('is-busy');
    if (announce) showToast(t('onlineUpdatingToast'));
    try {
      const granted = await ensureWallpaperHostPermission(settings.onlineSource);
      if (!granted) {
        await updateAndApply({ onlineWallpaperEnabled: false });
        showToast(t('onlinePermDeniedToast'));
        return false;
      }
      const next = await fetchAndCacheOnlineWallpaper(settings, getLang(), { existingCache: onlineCache });
      onlineCache = next;
      if (settings.autoAccent && next.accent) {
        await updateAndApply({ customAccent: next.accent });
      } else {
        applyAll();
      }
      if (announce) showToast(t('onlineUpdatedToast'));
      return true;
    } catch (error) {
      console.warn('Online wallpaper fetch failed:', error);
      if (announce) {
        if (error?.message === 'API_KEY_REQUIRED' || error?.message === 'API_KEY_INVALID') {
          showToast(t('onlineKeyMissingToast'));
          if (!onlineApikeyRow.hidden) onlineApikeyInput.focus();
        } else {
          showToast(t('onlineFailToast'));
        }
      }
      return false;
    } finally {
      onlineFetchBusy = false;
      onlineNextBtn.disabled = false;
      quickNextWallpaperBtn.disabled = false;
      quickNextWallpaperBtn.classList.remove('is-busy');
    }
  };

  quickNextWallpaperBtn.addEventListener('click', async () => {
    if (settings.onlineWallpaperEnabled) {
      await refreshOnlineWallpaper(true);
      return;
    }
    const gallery = settings.customWallpapers || [];
    if (gallery.length > 1) {
      const curIdx = gallery.indexOf(settings.customWallpaper);
      const nextWp = gallery[(curIdx + 1) % gallery.length];
      const extracted = await extractDominantAccent(nextWp);
      await updateAndApply({ customWallpaper: nextWp, customAccent: extracted });
    }
  });

  toggleOnlineWallpaper.addEventListener('change', async () => {
    const enabled = toggleOnlineWallpaper.checked;
    if (!enabled) {
      await updateAndApply({ onlineWallpaperEnabled: false });
      return;
    }
    const granted = await ensureWallpaperHostPermission(settings.onlineSource).catch(() => false);
    if (!granted) {
      toggleOnlineWallpaper.checked = false;
      showToast(t('onlinePermDeniedToast'));
      return;
    }
    await updateAndApply({ onlineWallpaperEnabled: true });
    await refreshOnlineWallpaper(true);
  });

  onlineNextBtn.addEventListener('click', () => refreshOnlineWallpaper(true));

  const saveCurrentOnlineWallpaper = async () => {
    if (!settings.onlineWallpaperEnabled) return;
    const src = onlineCache?.dataUrl || onlineCache?.imageUrl;
    if (!src) return;
    let href = src;
    let revokeUrl = null;
    try {
      if (!src.startsWith('data:')) {
        const res = await fetch(src);
        if (!res.ok) throw new Error('Download failed');
        const blob = await res.blob();
        revokeUrl = URL.createObjectURL(blob);
        href = revokeUrl;
      }
      const ext = href.startsWith('data:image/jpeg') ? 'jpg' : href.startsWith('data:image/png') ? 'png' : 'webp';
      const sourceTag = (onlineCache?.source || settings.onlineSource || 'online').replace(/[^a-z0-9_-]/gi, '');
      const a = document.createElement('a');
      a.href = href;
      a.download = `airwall-${sourceTag}-${Date.now()}.${ext}`;
      a.click();
      showToast(t('onlineSavedToast'));
    } catch {
      showToast(t('onlineFailToast'));
    } finally {
      if (revokeUrl) setTimeout(() => URL.revokeObjectURL(revokeUrl), 1000);
    }
  };

  quickSaveWallpaperBtn.addEventListener('click', saveCurrentOnlineWallpaper);
  onlineSaveBtn.addEventListener('click', saveCurrentOnlineWallpaper);

  onlineSourceSelect.addEventListener('change', async () => {
    const src = onlineSourceSelect.value;
    const granted = await ensureWallpaperHostPermission(src).catch(() => false);
    if (!granted) {
      onlineSourceSelect.value = settings.onlineSource;
      showToast(t('onlinePermDeniedToast'));
      return;
    }
    await updateAndApply({ onlineSource: src });
    if (['unsplash', 'pexels', 'pixabay'].includes(src) && !resolveOnlineApiKey(settings, src)) {
      showToast(t('onlineKeyMissingToast'));
      onlineApikeyInput.focus();
      return;
    }
    await refreshOnlineWallpaper(true);
  });

  onlineStyleSelect.addEventListener('change', async () => {
    await updateAndApply({ onlineStyle: onlineStyleSelect.value });
    if (onlineStyleSelect.value !== 'custom') {
      await refreshOnlineWallpaper(true);
    } else {
      onlineCustomInput.focus();
    }
  });

  const toggleBitMask = (curMask, idx) => {
    const bits = (curMask || '111').split('');
    bits[idx] = bits[idx] === '1' ? '0' : '1';
    const next = bits.join('');
    return next === '000' ? curMask : next;
  };

  for (const chip of onlineCatChips) {
    chip.addEventListener('click', async () => {
      const nextCats = toggleBitMask(settings.onlineCategories, Number(chip.dataset.catIdx));
      if (nextCats === settings.onlineCategories) return;
      await updateAndApply({ onlineCategories: nextCats });
      if (settings.onlineWallpaperEnabled) await refreshOnlineWallpaper(true);
    });
  }

  for (const chip of onlinePurChips) {
    chip.addEventListener('click', async () => {
      const nextPur = toggleBitMask(settings.onlinePurity, Number(chip.dataset.purIdx));
      if (nextPur === settings.onlinePurity) return;
      await updateAndApply({ onlinePurity: nextPur });
      if (settings.onlineWallpaperEnabled) await refreshOnlineWallpaper(true);
    });
  }

  onlineApikeyBtn.addEventListener('click', async () => {
    const src = settings.onlineSource;
    const keyVal = onlineApikeyInput.value.trim();
    const nextKeys = { ...(settings.onlineApiKeys || {}) };
    if (keyVal) nextKeys[src] = keyVal;
    else delete nextKeys[src];
    const patch = { onlineApiKeys: nextKeys };
    if (src === 'wallhaven') patch.onlineApiKey = keyVal;
    await updateAndApply(patch);
    if (settings.onlineWallpaperEnabled) await refreshOnlineWallpaper(true);
  });

  onlineApplyBtn.addEventListener('click', async () => {
    await updateAndApply({ onlineCustomQuery: onlineCustomInput.value.trim() });
    await refreshOnlineWallpaper(true);
  });

  onlineIntervalSelect.addEventListener('change', async () => {
    await updateAndApply({ onlineInterval: onlineIntervalSelect.value });
  });

  preferredAiSelect.addEventListener('change', async () => {
    await updateAndApply({ preferredAiId: preferredAiSelect.value });
  });

  toggleSync.addEventListener('change', async () => {
    const enabled = toggleSync.checked;
    await updateAndApply({ syncEnabled: enabled });
  });

  saveTabsBtn.addEventListener('click', async () => {
    const res = await saveCurrentWindowSession();
    if (res.status === 'denied') {
      showToast(t('sessionDeniedToast'));
    } else if (res.status === 'empty' || res.status === 'unavailable') {
      showToast(t('sessionEmptyToast'));
    } else {
      savedSessions = res.sessions || [];
      renderSavedSessions();
      showToast(t('sessionSavedToast', { count: res.count }));
    }
  });

  enableHistoryBtn.addEventListener('click', async () => {
    const granted = await ensureOptionalPermission('history').catch(() => false);
    showToast(t(granted ? 'historyGrantedToast' : 'historyDeniedToast'));
  });

  let lastMailLaunchAt = 0;
  feedbackEmailBtn.addEventListener('click', async () => {
    const now = Date.now();
    if (now - lastMailLaunchAt < 1500) return;
    lastMailLaunchAt = now;
    feedbackEmailBtn.disabled = true;
    setTimeout(() => {
      feedbackEmailBtn.disabled = false;
    }, 1500);

    const addr = ['airwall', 'solleam.com'].join('@');
    const subject = encodeURIComponent(t('feedbackEmailSubject'));
    const mailLink = document.createElement('a');
    mailLink.href = `mailto:${addr}?subject=${subject}`;
    mailLink.click();
    try {
      await navigator.clipboard.writeText(addr);
      showToast(t('feedbackEmailCopiedToast'));
    } catch {
      showToast(addr);
    }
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
    const {
      customWallpaper: _cw,
      customWallpapers: _cws,
      onlineApiKey: _key,
      onlineApiKeys: _keys,
      ...exportData
    } = settings;
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'airwall-config.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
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
    const defaultWorkspaces = getDefaultWorkspaces(settings.language);
    const resetState = {
      ...DEFAULT_SETTINGS,
      language: settings.language,
      onboardingDismissed: true,
      workspaces: defaultWorkspaces,
      shortcuts: defaultWorkspaces[0].shortcuts.map((item) => ({ ...item })),
      activeWorkspaceId: defaultWorkspaces[0].id
    };
    onlineCache = null;
    try {
      if (globalThis.chrome?.storage?.local?.remove) {
        await chrome.storage.local.remove(ONLINE_WALLPAPER_CACHE_KEY);
      } else {
        localStorage.removeItem(ONLINE_WALLPAPER_CACHE_KEY);
      }
    } catch {
      // Ignore cleanup errors.
    }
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

async function maybeRotateWallpaper() {
  const gallery = settings.customWallpapers || [];
  if (gallery.length <= 1 || settings.wallpaperRotation === 'manual') return;
  const today = new Date().toISOString().slice(0, 10);
  if (settings.wallpaperRotation === 'daily' && settings.wallpaperRotatedDay === today) return;

  const curIdx = gallery.indexOf(settings.customWallpaper);
  const nextIdx = (curIdx + 1) % gallery.length;
  const nextWallpaper = gallery[nextIdx];
  const nextAccent = settings.autoAccent ? await extractDominantAccent(nextWallpaper) : settings.customAccent;
  settings = await saveSettings({
    customWallpaper: nextWallpaper,
    customAccent: nextAccent,
    wallpaperRotatedDay: today
  });
}

async function init() {
  settings = await loadSettings();
  if (settings.syncEnabled) {
    const synced = await pullSyncedSettings();
    if (synced && (!settings.syncUpdatedAt || (synced.syncUpdatedAt || 0) > settings.syncUpdatedAt)) {
      settings = await saveSettings(synced);
    }
  }
  await maybeRotateWallpaper();
  onlineCache = await readOnlineWallpaperCache();
  if (settings.onlineWallpaperEnabled && settings.autoAccent && onlineCache?.accent) {
    settings.customAccent = onlineCache.accent;
  }
  applyAll();
  await refreshExternalStates();
  bindEvents();

  const maybeAutoRotateOnline = async (isBoot = false) => {
    if (!settings.onlineWallpaperEnabled || onlineFetchBusy) return;
    if (!isBoot && Date.now() < onlineAutoRetryAt) return;
    if (!shouldRotateOnlineWallpaper(onlineCache, settings, isBoot)) return;
    onlineFetchBusy = true;
    try {
      const next = await fetchAndCacheOnlineWallpaper(settings, getLang(), { existingCache: onlineCache });
      onlineCache = next;
      onlineAutoRetryAt = 0;
      if (settings.autoAccent && next.accent) {
        await updateAndApply({ customAccent: next.accent });
      } else {
        applyAll();
      }
    } catch {
      // Back off 60s on network/rate-limit failures instead of retrying every second.
      onlineAutoRetryAt = Date.now() + 60 * 1000;
    } finally {
      onlineFetchBusy = false;
    }
  };

  maybeAutoRotateOnline(true);

  if (globalThis.chrome?.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      if (changes[POMO_STATE_KEY] || changes[NOISE_STATE_KEY] || changes[SESSIONS_KEY] || changes.airwall_sticky_notes) {
        refreshExternalStates();
      }
      if (changes[ONLINE_WALLPAPER_CACHE_KEY]?.newValue) {
        onlineCache = changes[ONLINE_WALLPAPER_CACHE_KEY].newValue;
        if (settings.onlineWallpaperEnabled && settings.autoAccent && onlineCache?.accent) {
          settings.customAccent = onlineCache.accent;
        }
        applyAll();
      }
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      maybeAutoRotateOnline(false);
    }
  });

  setInterval(() => {
    updateClock();
    renderLivePill();
    if (settings.colorScheme === 'daylight') {
      applyPresetVariables(document.documentElement, settings);
      wallpaperEl.dataset.daylight = getDaylightPhase();
    }
    maybeAutoRotateOnline(false);
  }, 1000);
}

init();
