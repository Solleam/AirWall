(() => {
  try {
    if (localStorage.getItem('airwall-site-lang') === 'en') {
      location.replace(`en/${location.hash}`);
    }
  } catch {
    // Stay on default page if storage/navigation fails.
  }
})();
