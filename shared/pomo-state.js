export const POMO_STATE_KEY = 'airwall_pomo_state';

export const POMO_MODES = {
  focus: { id: 'focus', seconds: 25 * 60 },
  short: { id: 'short', seconds: 5 * 60 },
  long: { id: 'long', seconds: 15 * 60 }
};

export function normalizePomoState(raw) {
  const mode = raw?.mode && POMO_MODES[raw.mode] ? raw.mode : 'focus';
  const defaultSec = POMO_MODES[mode].seconds;
  return {
    mode,
    running: Boolean(raw?.running),
    endAt: Number(raw?.endAt) || 0,
    remainingSec: Number.isFinite(Number(raw?.remainingSec)) ? Math.max(0, Math.round(Number(raw.remainingSec))) : defaultSec,
    completed: Number(raw?.completed) || 0
  };
}

export function computeRemainingSeconds(state, now = Date.now()) {
  if (!state.running || !state.endAt) return state.remainingSec;
  return Math.max(0, Math.ceil((state.endAt - now) / 1000));
}

export async function readPomoState() {
  try {
    if (globalThis.chrome?.storage?.local) {
      const res = await chrome.storage.local.get(POMO_STATE_KEY);
      return normalizePomoState(res?.[POMO_STATE_KEY]);
    }
    const raw = localStorage.getItem(POMO_STATE_KEY);
    return normalizePomoState(raw ? JSON.parse(raw) : null);
  } catch {
    return normalizePomoState(null);
  }
}

export async function writePomoState(next) {
  const clean = normalizePomoState(next);
  try {
    if (globalThis.chrome?.storage?.local) {
      await chrome.storage.local.set({ [POMO_STATE_KEY]: clean });
    } else {
      localStorage.setItem(POMO_STATE_KEY, JSON.stringify(clean));
    }
  } catch {
    // Ignore storage write limits cleanly.
  }
  return clean;
}
