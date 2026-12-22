import { DEFAULT_SETTINGS, STORAGE_KEY } from '../shared/presets.js';
import { buildInitialInstallShortcuts } from '../shared/shortcut-import.js';

chrome.runtime.onInstalled.addListener(async (details) => {
  try {
    if (details.reason === 'install') {
      const existing = await chrome.storage.local.get(STORAGE_KEY);
      if (!existing[STORAGE_KEY]) {
        const uiLang = globalThis.chrome?.i18n?.getUILanguage?.() || 'auto';
        const shortcuts = await buildInitialInstallShortcuts(uiLang);
        await chrome.storage.local.set({
          [STORAGE_KEY]: { ...DEFAULT_SETTINGS, shortcuts }
        });
      }
    }
  } catch (error) {
    console.error('AirWall failed to initialize default settings:', error);
  }
});
