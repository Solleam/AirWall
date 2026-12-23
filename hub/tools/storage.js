/** Read JSON-serializable state from chrome.storage.local with localStorage fallback. */
export async function readHubData(key, fallback) {
  try {
    if (globalThis.chrome?.storage?.local) {
      const res = await chrome.storage.local.get(key);
      if (res && key in res) return res[key];
    }
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

/** Persist JSON-serializable state to chrome.storage.local or localStorage. */
export async function writeHubData(key, value) {
  try {
    if (globalThis.chrome?.storage?.local) {
      await chrome.storage.local.set({ [key]: value });
      return;
    }
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage write limits cleanly.
  }
}
