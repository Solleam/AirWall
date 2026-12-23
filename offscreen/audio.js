import { createNoiseEngine } from '../shared/noise-synth.js';

const engine = createNoiseEngine();
let sleepTimer = null;

function clearSleep() {
  if (sleepTimer) {
    clearTimeout(sleepTimer);
    sleepTimer = null;
  }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || message.target !== 'offscreen-audio') return false;

  if (message.action === 'start') {
    const ok = engine.start(message.volumes);
    clearSleep();
    if (ok && Number(message.sleepMinutes) > 0) {
      sleepTimer = setTimeout(() => {
        engine.stop();
        chrome.runtime.sendMessage({ type: 'airwall-offscreen-stopped' }).catch(() => {});
      }, Number(message.sleepMinutes) * 60 * 1000);
    }
    sendResponse({ ok });
    return false;
  }

  if (message.action === 'volumes') {
    engine.setVolumes(message.volumes);
    sendResponse({ ok: true });
    return false;
  }

  if (message.action === 'stop') {
    clearSleep();
    engine.stop();
    sendResponse({ ok: true });
    return false;
  }

  return false;
});
