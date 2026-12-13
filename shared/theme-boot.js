(() => {
  try {
    const saved = localStorage.getItem('airwall-color-scheme');
    if (saved === 'light' || saved === 'dark') {
      const meta = document.querySelector('meta[name="color-scheme"]');
      if (meta) meta.setAttribute('content', saved);
    }
  } catch {
    // Ignore storage access errors; fall back to system color-scheme.
  }
})();
