(() => {
  try {
    const saved = localStorage.getItem('airwall-color-scheme');
    let resolved = saved;
    if (saved === 'daylight') {
      const h = new Date().getHours();
      resolved = h >= 6 && h < 19 ? 'light' : 'dark';
    }
    if (resolved === 'light' || resolved === 'dark') {
      const meta = document.querySelector('meta[name="color-scheme"]');
      if (meta) meta.setAttribute('content', resolved);
    }
  } catch {
    // Ignore storage access errors; fall back to system color-scheme.
  }
})();
