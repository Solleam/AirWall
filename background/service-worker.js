import { DEFAULT_SETTINGS, STORAGE_KEY, getDefaultShortcuts } from '../shared/presets.js';
import { readBookmarksBarItems } from '../shared/bookmarks-import.js';
import { NOISE_CHANNELS, NOISE_STATE_KEY } from '../shared/noise-synth.js';

const OFFSCREEN_URL = 'offscreen/audio.html';

async function ensureOffscreenAudio() {
  if (!globalThis.chrome?.offscreen?.createDocument) return false;
  if (chrome.runtime?.getContexts) {
    const contexts = await chrome.runtime.getContexts({
      contextTypes: ['OFFSCREEN_DOCUMENT'],
      documentUrls: [chrome.runtime.getURL(OFFSCREEN_URL)]
    });
    if (contexts.length > 0) return true;
  }
  await chrome.offscreen.createDocument({
    url: OFFSCREEN_URL,
    reasons: ['AUDIO_PLAYBACK'],
    justification: 'Play ambient white-noise soundscapes across browser tabs for AirWall.'
  });
  return true;
}

async function handleNoiseControl(msg) {
  const stored = (await chrome.storage.local.get(NOISE_STATE_KEY))[NOISE_STATE_KEY] || {};
  const defaultVols = Object.fromEntries(NOISE_CHANNELS.map((c) => [c.id, c.defaultVol]));
  const volumes = { ...defaultVols, ...(stored.volumes || {}), ...(msg.volumes || {}) };

  if (msg.action === 'start') {
    const hasOffscreen = await ensureOffscreenAudio();
    if (!hasOffscreen) return { ok: false };
    await chrome.runtime.sendMessage({
      target: 'offscreen-audio',
      action: 'start',
      volumes,
      sleepMinutes: Number(msg.sleepMinutes) || 0
    });
    const nextState = {
      playing: true,
      volumes,
      sleepMinutes: Number(msg.sleepMinutes) || 0,
      sleepEndsAt: Number(msg.sleepMinutes) > 0 ? Date.now() + Number(msg.sleepMinutes) * 60 * 1000 : 0
    };
    await chrome.storage.local.set({ [NOISE_STATE_KEY]: nextState });
    return { ok: true, state: nextState };
  }

  if (msg.action === 'volumes') {
    const nextState = { ...stored, volumes };
    await chrome.storage.local.set({ [NOISE_STATE_KEY]: nextState });
    if (stored.playing) {
      await chrome.runtime.sendMessage({ target: 'offscreen-audio', action: 'volumes', volumes }).catch(() => {});
    }
    return { ok: true, state: nextState };
  }

  if (msg.action === 'stop') {
    await chrome.runtime.sendMessage({ target: 'offscreen-audio', action: 'stop' }).catch(() => {});
    if (globalThis.chrome?.offscreen?.closeDocument) {
      await chrome.offscreen.closeDocument().catch(() => {});
    }
    const nextState = { ...stored, playing: false, volumes, sleepEndsAt: 0 };
    await chrome.storage.local.set({ [NOISE_STATE_KEY]: nextState });
    return { ok: true, state: nextState };
  }

  return { ok: true, state: stored };
}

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

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'airwall-read-bookmarks') {
    readBookmarksBarItems()
      .then((items) => sendResponse({ ok: Array.isArray(items), items: items || [] }))
      .catch(() => sendResponse({ ok: false, items: [] }));
    return true;
  }

  if (message?.type === 'airwall-noise-control') {
    handleNoiseControl(message)
      .then(sendResponse)
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (message?.type === 'airwall-offscreen-stopped') {
    chrome.storage.local.get(NOISE_STATE_KEY).then((res) => {
      const cur = res[NOISE_STATE_KEY] || {};
      return chrome.storage.local.set({ [NOISE_STATE_KEY]: { ...cur, playing: false, sleepEndsAt: 0 } });
    }).catch(() => {});
    return false;
  }

  return false;
});
