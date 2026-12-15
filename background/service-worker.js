import { DEFAULT_SETTINGS, STORAGE_KEY } from '../shared/presets.js';

chrome.runtime.onInstalled.addListener(async (details) => {
  try {
    if (details.reason === 'install') {
      const existing = await chrome.storage.local.get(STORAGE_KEY);
      if (!existing[STORAGE_KEY]) {
        await chrome.storage.local.set({ [STORAGE_KEY]: DEFAULT_SETTINGS });
      }
    }
  } catch (error) {
    console.error('AirWall failed to initialize default settings:', error);
  }
});
