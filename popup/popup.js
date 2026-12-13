import { createTranslator, resolveLanguage } from '../shared/i18n.js';
import {
  STORAGE_KEY,
  WALLPAPER_PRESETS,
  applyPresetVariables,
  loadSettings,
  mergeWithDefaults,
  saveSettings,
  syncColorSchemePreference,
  syncLanguagePreference
} from '../shared/presets.js';

let settings = mergeWithDefaults(null);
const systemDarkMedia = window.matchMedia('(prefers-color-scheme: dark)');

const popupSubtitle = document.getElementById('popup-subtitle');
const popupLangBtn = document.getElementById('popup-lang-btn');
const openNewtabBtn = document.getElementById('open-newtab-btn');
const popupAppearanceLabel = document.getElementById('popup-appearance-label');
const popupSchemeGroup = document.getElementById('popup-scheme-group');
const schemeButtons = document.querySelectorAll('[data-scheme]');
const popupSchemeSystem = document.getElementById('popup-scheme-system');
const popupSchemeLight = document.getElementById('popup-scheme-light');
const popupSchemeDark = document.getElementById('popup-scheme-dark');
const popupPresetsLabel = document.getElementById('popup-presets-label');
const presetGrid = document.getElementById('popup-preset-grid');
const popupTogglesLabel = document.getElementById('popup-toggles-label');
const popupLabelMotion = document.getElementById('popup-label-motion');
const popupLabelSearch = document.getElementById('popup-label-search');
const popupLabelShortcuts = document.getElementById('popup-label-shortcuts');
const popupLabelFocus = document.getElementById('popup-label-focus');
const popupFooterText = document.getElementById('popup-footer-text');

const toggleMotion = document.getElementById('popup-toggle-motion');
const toggleSearch = document.getElementById('popup-toggle-search');
const toggleShortcuts = document.getElementById('popup-toggle-shortcuts');
const toggleFocus = document.getElementById('popup-toggle-focus');

function getLang() {
  return resolveLanguage(settings.language);
}

function t(key, vars) {
  return createTranslator(getLang())(key, vars);
}

function isDarkEffective() {
  if (settings.colorScheme === 'dark') return true;
  if (settings.colorScheme === 'light') return false;
  return systemDarkMedia.matches;
}

function applyLocalizedCopy() {
  const lang = getLang();
  document.title = t('popupTitle');
  document.documentElement.lang = lang;
  popupSubtitle.textContent = t('brandSubtitle');
  popupLangBtn.textContent = t('langShort');
  popupLangBtn.setAttribute('aria-label', t('langToggleAria'));
  openNewtabBtn.textContent = t('openNewTabBtn');

  popupAppearanceLabel.textContent = t('appearanceSection');
  popupSchemeGroup.setAttribute('aria-label', t('appearanceSection'));
  popupSchemeSystem.textContent = t('schemeSystem');
  popupSchemeLight.textContent = t('schemeLight');
  popupSchemeDark.textContent = t('schemeDark');

  popupPresetsLabel.textContent = t('presetsSection');
  popupTogglesLabel.textContent = t('popupQuickToggles');
  popupLabelMotion.textContent = t('popupToggleMotion');
  popupLabelSearch.textContent = t('popupToggleSearch');
  popupLabelShortcuts.textContent = t('popupToggleShortcuts');
  popupLabelFocus.textContent = t('popupToggleFocus');
  popupFooterText.textContent = t('popupFooter');
}

function renderPresets() {
  const darkMode = isDarkEffective();
  const presetNames = t('presets');
  presetGrid.replaceChildren();

  for (const preset of WALLPAPER_PRESETS) {
    const palette = darkMode ? preset.dark : preset.light;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-btn';
    btn.setAttribute('aria-pressed', String(settings.presetId === preset.id && !settings.customWallpaper));

    const swatch = document.createElement('span');
    swatch.className = 'preset-swatch';
    swatch.style.background = `linear-gradient(135deg, ${palette.grad1}, ${palette.grad2}, ${palette.accent})`;

    const name = document.createElement('span');
    name.className = 'preset-name';
    name.textContent = (presetNames && presetNames[preset.id]) || preset.name;

    btn.append(swatch, name);
    btn.addEventListener('click', async () => {
      await updateAndApply({ presetId: preset.id, customWallpaper: '' });
    });

    presetGrid.appendChild(btn);
  }
}

function render() {
  syncColorSchemePreference(settings.colorScheme);
  syncLanguagePreference(settings.language);
  applyPresetVariables(document.documentElement, settings);
  applyLocalizedCopy();

  for (const btn of schemeButtons) {
    btn.setAttribute('aria-checked', String(btn.dataset.scheme === settings.colorScheme));
  }

  toggleMotion.checked = settings.motionEnabled;
  toggleSearch.checked = settings.showSearch;
  toggleShortcuts.checked = settings.showShortcuts;
  toggleFocus.checked = settings.showFocusNote;

  renderPresets();
}

async function updateAndApply(patch) {
  settings = await saveSettings(patch);
  render();
}

function bindEvents() {
  popupLangBtn.addEventListener('click', async () => {
    const nextLang = getLang() === 'zh-CN' ? 'en' : 'zh-CN';
    await updateAndApply({ language: nextLang });
  });

  openNewtabBtn.addEventListener('click', async () => {
    if (globalThis.chrome?.tabs?.create) {
      await chrome.tabs.create({ url: 'chrome://newtab' });
      window.close();
    } else {
      window.open('../newtab/newtab.html', '_blank', 'noopener');
    }
  });

  for (const btn of schemeButtons) {
    btn.addEventListener('click', async () => {
      await updateAndApply({ colorScheme: btn.dataset.scheme });
    });
  }

  systemDarkMedia.addEventListener('change', () => {
    renderPresets();
  });

  const toggleBindings = [
    [toggleMotion, 'motionEnabled'],
    [toggleSearch, 'showSearch'],
    [toggleShortcuts, 'showShortcuts'],
    [toggleFocus, 'showFocusNote']
  ];
  for (const [el, key] of toggleBindings) {
    el.addEventListener('change', async () => {
      await updateAndApply({ [key]: el.checked });
    });
  }

  globalThis.chrome?.storage?.onChanged?.addListener((changes, areaName) => {
    if (areaName !== 'local' || !changes[STORAGE_KEY]) return;
    settings = mergeWithDefaults(changes[STORAGE_KEY].newValue);
    render();
  });
}

async function init() {
  settings = await loadSettings();
  render();
  bindEvents();
}

init();
