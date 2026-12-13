import {
  STORAGE_KEY,
  WALLPAPER_PRESETS,
  applyPresetVariables,
  loadSettings,
  mergeWithDefaults,
  saveSettings,
  syncColorSchemePreference
} from '../shared/presets.js';

let settings = mergeWithDefaults(null);
const systemDarkMedia = window.matchMedia('(prefers-color-scheme: dark)');

const openNewtabBtn = document.getElementById('open-newtab-btn');
const schemeButtons = document.querySelectorAll('[data-scheme]');
const presetGrid = document.getElementById('popup-preset-grid');

const toggleMotion = document.getElementById('popup-toggle-motion');
const toggleSearch = document.getElementById('popup-toggle-search');
const toggleShortcuts = document.getElementById('popup-toggle-shortcuts');
const toggleFocus = document.getElementById('popup-toggle-focus');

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
    btn.className = 'preset-btn';
    btn.setAttribute('aria-pressed', String(settings.presetId === preset.id && !settings.customWallpaper));

    const swatch = document.createElement('span');
    swatch.className = 'preset-swatch';
    swatch.style.background = `linear-gradient(135deg, ${palette.grad1}, ${palette.grad2}, ${palette.accent})`;

    const name = document.createElement('span');
    name.className = 'preset-name';
    name.textContent = preset.name;

    btn.append(swatch, name);
    btn.addEventListener('click', async () => {
      await updateAndApply({ presetId: preset.id, customWallpaper: '' });
    });

    presetGrid.appendChild(btn);
  }
}

function render() {
  syncColorSchemePreference(settings.colorScheme);
  applyPresetVariables(document.documentElement, settings);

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
