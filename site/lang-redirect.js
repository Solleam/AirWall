(() => {
  try {
    const saved = localStorage.getItem('airwall-site-lang');
    const prefersZh = (navigator.language || '').toLowerCase().startsWith('zh');
    if (saved === 'en' || (!saved && !prefersZh)) {
      location.replace(`en/${location.hash}`);
    }
  } catch {
    // Stay on default page if storage/navigation fails.
  }
})();
