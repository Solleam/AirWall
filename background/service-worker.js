import { DEFAULT_SETTINGS, STORAGE_KEY, getDefaultShortcuts } from '../shared/presets.js';

chrome.runtime.onInstalled.addListener(async (details) => {
  try {
    if (details.reason === 'install') {
      const existing = await chrome.storage.local.get(STORAGE_KEY);
      if (!existing[STORAGE_KEY]) {
        const uiLang = globalThis.chrome?.i18n?.getUILanguage?.() || 'auto';
        await chrome.storage.local.set({
          [STORAGE_KEY]: {
            ...DEFAULT_SETTINGS,
            onboardingDismissed: false,
            shortcuts: getDefaultShortcuts(uiLang)
          }
        });
      }
    }
  } catch (error) {
    console.error('AirWall failed to initialize default settings:', error);
  }
});
