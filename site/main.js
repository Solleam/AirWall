const LANG_STORAGE_KEY = 'airwall-site-lang';
const STARS_CACHE_KEY = 'airwall-stars-cache';
const isZh = document.documentElement.lang.toLowerCase().startsWith('zh');

const PRESETS = {
  'ether-mist': {
    label: isZh ? '晴空微风 · Ether Mist' : 'Ether Mist',
    light: { bg: 'linear-gradient(135deg, #7dd3fc, #dff1ff, #a5b4fc)', o1: 'rgba(14,165,233,.56)', o2: 'rgba(99,102,241,.44)' },
    dark: { bg: 'linear-gradient(135deg, #050f22, #0c3560, #251e62)', o1: 'rgba(56,189,248,.48)', o2: 'rgba(129,140,248,.44)' }
  },
  'aurora-silk': {
    label: isZh ? '极光轻纱 · Aurora Silk' : 'Aurora Silk',
    light: { bg: 'linear-gradient(135deg, #6ee7b7, #dcfcf0, #c4b5fd)', o1: 'rgba(16,185,129,.50)', o2: 'rgba(14,165,233,.48)' },
    dark: { bg: 'linear-gradient(135deg, #03151b, #064e3b, #2e1659)', o1: 'rgba(16,185,129,.46)', o2: 'rgba(168,85,247,.38)' }
  },
  'peach-cloud': {
    label: isZh ? '暮色云岚 · Sunset Cloud' : 'Sunset Cloud',
    light: { bg: 'linear-gradient(135deg, #fdba74, #ffedf2, #f9a8d4)', o1: 'rgba(249,115,22,.48)', o2: 'rgba(236,72,153,.44)' },
    dark: { bg: 'linear-gradient(135deg, #190a1a, #531838, #552116)', o1: 'rgba(244,114,182,.42)', o2: 'rgba(251,146,60,.36)' }
  },
  'glacier-glass': {
    label: isZh ? '冰川棱镜 · Glacier Prism' : 'Glacier Prism',
    light: { bg: 'linear-gradient(135deg, #93c5fd, #e2effc, #bae6fd)', o1: 'rgba(59,130,246,.44)', o2: 'rgba(34,211,238,.42)' },
    dark: { bg: 'linear-gradient(135deg, #070e1c, #14335c, #1e1b4b)', o1: 'rgba(96,165,250,.42)', o2: 'rgba(34,211,238,.36)' }
  },
  'forest-dew': {
    label: isZh ? '森氧晨露 · Forest Dew' : 'Forest Dew',
    light: { bg: 'linear-gradient(135deg, #86efac, #e5f9eb, #99f6e4)', o1: 'rgba(34,197,94,.46)', o2: 'rgba(20,184,166,.44)' },
    dark: { bg: 'linear-gradient(135deg, #04140d, #0e3f28, #0b3b3c)', o1: 'rgba(52,211,153,.40)', o2: 'rgba(45,212,191,.34)' }
  },
  'obsidian-air': {
    label: isZh ? '曜石微澜 · Obsidian Air' : 'Obsidian Air',
    light: { bg: 'linear-gradient(135deg, #a5b4fc, #eaeaff, #93c5fd)', o1: 'rgba(99,102,241,.46)', o2: 'rgba(139,92,246,.40)' },
    dark: { bg: 'linear-gradient(135deg, #05070e, #1a2042, #2d1c52)', o1: 'rgba(129,140,248,.44)', o2: 'rgba(167,139,250,.38)' }
  }
};

function setupLanguageMemory() {
  for (const link of document.querySelectorAll('a[data-site-lang]')) {
    link.addEventListener('click', () => {
      try {
        localStorage.setItem(LANG_STORAGE_KEY, link.dataset.siteLang);
      } catch {
        // Ignore storage errors.
      }
    });
  }
}

function setupSplitComparison() {
  const viewport = document.getElementById('split-viewport');
  const rule = document.getElementById('split-rule');
  const replayBtn = document.getElementById('split-replay');
  if (!viewport) return;

  const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = 54;
  let target = 54;
  let animFrame = 0;
  let sweepFrame = 0;
  let userEngaged = false;

  const applySplit = (percent) => {
    current = Math.min(100, Math.max(0, percent));
    viewport.style.setProperty('--split', `${current.toFixed(2)}%`);
    viewport.setAttribute('aria-valuenow', String(Math.round(current)));
    if (rule) {
      rule.style.opacity = current > 2.5 && current < 97.5 ? '1' : '0';
    }
  };

  const stopAnimations = () => {
    cancelAnimationFrame(animFrame);
    cancelAnimationFrame(sweepFrame);
    animFrame = 0;
    sweepFrame = 0;
  };

  const stepTowardTarget = () => {
    const delta = target - current;
    if (Math.abs(delta) < 0.08) {
      applySplit(target);
      animFrame = 0;
      return;
    }
    applySplit(current + delta * 0.18);
    animFrame = requestAnimationFrame(stepTowardTarget);
  };

  const moveTo = (percent) => {
    target = Math.min(100, Math.max(0, percent));
    if (prefersReduced) {
      applySplit(target);
      return;
    }
    if (!animFrame) {
      animFrame = requestAnimationFrame(stepTowardTarget);
    }
  };

  const runSweep = (from, to, duration, onComplete) => {
    stopAnimations();
    if (prefersReduced) {
      applySplit(to);
      target = to;
      onComplete?.();
      return;
    }
    const startAt = performance.now();
    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
    const frame = (now) => {
      const progress = Math.min(1, (now - startAt) / duration);
      const nextVal = from + (to - from) * easeOutCubic(progress);
      applySplit(nextVal);
      target = nextVal;
      if (progress < 1) {
        sweepFrame = requestAnimationFrame(frame);
      } else {
        sweepFrame = 0;
        onComplete?.();
      }
    };
    sweepFrame = requestAnimationFrame(frame);
  };

  const clientXToPercent = (clientX) => {
    const rect = viewport.getBoundingClientRect();
    if (!rect.width) return 54;
    return ((clientX - rect.left) / rect.width) * 100;
  };

  viewport.addEventListener('pointerdown', (event) => {
    userEngaged = true;
    stopAnimations();
    viewport.setPointerCapture(event.pointerId);
    moveTo(clientXToPercent(event.clientX));
  });

  viewport.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'mouse' || viewport.hasPointerCapture(event.pointerId)) {
      if (!userEngaged) {
        userEngaged = true;
        cancelAnimationFrame(sweepFrame);
        sweepFrame = 0;
      }
      moveTo(clientXToPercent(event.clientX));
    }
  });

  viewport.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      userEngaged = true;
      stopAnimations();
      moveTo(target + (event.key === 'ArrowRight' ? 8 : -8));
    } else if (event.key === 'Home') {
      event.preventDefault();
      userEngaged = true;
      moveTo(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      userEngaged = true;
      moveTo(100);
    }
  });

  replayBtn?.addEventListener('click', () => {
    userEngaged = true;
    runSweep(8, 92, 950, () => {
      runSweep(92, 54, 750);
    });
  });

  if (prefersReduced || !('IntersectionObserver' in window)) {
    applySplit(54);
    return;
  }

  applySplit(8);
  const introObserver = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting) {
        introObserver.disconnect();
        setTimeout(() => {
          if (!userEngaged) runSweep(8, 54, 1200);
        }, 300);
      }
    },
    { threshold: 0.15 }
  );
  introObserver.observe(viewport);
}

function setupStudioDemo() {
  const preview = document.getElementById('studio-preview');
  const orb1 = document.getElementById('studio-orb-1');
  const orb2 = document.getElementById('studio-orb-2');
  const caption = document.getElementById('studio-caption');
  const blurInput = document.getElementById('demo-blur');
  const blurOut = document.getElementById('demo-blur-val');
  const opacityInput = document.getElementById('demo-opacity');
  const opacityOut = document.getElementById('demo-opacity-val');
  const modeBtns = document.querySelectorAll('[data-demo-mode]');
  const swatchBtns = document.querySelectorAll('[data-demo-preset]');

  if (!preview || !swatchBtns.length) return;

  let activePreset = 'ether-mist';
  let activeMode = 'dark';

  const render = () => {
    const entry = PRESETS[activePreset] || PRESETS['ether-mist'];
    const palette = entry[activeMode];

    preview.style.background = palette.bg;
    if (orb1) orb1.style.background = `radial-gradient(circle, ${palette.o1}, transparent 70%)`;
    if (orb2) orb2.style.background = `radial-gradient(circle, ${palette.o2}, transparent 70%)`;
    if (caption) caption.textContent = entry.label;

    const isLight = activeMode === 'light';
    preview.style.setProperty('--demo-surface', isLight ? '#ffffff' : '#0f172a');
    preview.style.setProperty('--demo-ink', isLight ? '#0f172a' : '#f8fafc');
    preview.style.setProperty(
      '--demo-card-border',
      isLight ? 'rgba(255, 255, 255, 0.78)' : 'rgba(255, 255, 255, 0.2)'
    );

    if (blurInput && blurOut) {
      preview.style.setProperty('--demo-blur', `${blurInput.value}px`);
      blurOut.textContent = `${blurInput.value}px`;
    }
    if (opacityInput && opacityOut) {
      preview.style.setProperty('--demo-alpha', `${Number(opacityInput.value) / 100}`);
      opacityOut.textContent = `${opacityInput.value}%`;
    }

    for (const btn of modeBtns) {
      btn.setAttribute('aria-pressed', String(btn.dataset.demoMode === activeMode));
    }
    for (const btn of swatchBtns) {
      btn.setAttribute('aria-pressed', String(btn.dataset.demoPreset === activePreset));
    }
  };

  for (const btn of modeBtns) {
    btn.addEventListener('click', () => {
      activeMode = btn.dataset.demoMode;
      render();
    });
  }
  for (const btn of swatchBtns) {
    btn.addEventListener('click', () => {
      activePreset = btn.dataset.demoPreset;
      render();
    });
  }
  blurInput?.addEventListener('input', render);
  opacityInput?.addEventListener('input', render);

  render();
}

function setupInstallTabs() {
  const tabBar = document.querySelector('.aw-tab-bar');
  if (!tabBar) return;
  const tabs = tabBar.querySelectorAll('[role="tab"]');
  const panels = document.querySelectorAll('.aw-tab-panel');

  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      for (const item of tabs) {
        item.setAttribute('aria-selected', String(item === tab));
      }
      for (const panel of panels) {
        panel.classList.toggle('is-active', panel.dataset.panel === tab.dataset.tab);
      }
    });
  }
}

function setupCopyButtons() {
  const defaultLabel = isZh ? '复制' : 'Copy';
  const copiedLabel = isZh ? '已复制' : 'Copied';

  for (const btn of document.querySelectorAll('.aw-copy-btn')) {
    btn.addEventListener('click', async () => {
      const target = document.getElementById(btn.dataset.copyTarget);
      if (!target) return;
      try {
        await navigator.clipboard.writeText(target.textContent);
        btn.textContent = copiedLabel;
        setTimeout(() => {
          btn.textContent = defaultLabel;
        }, 1600);
      } catch {
        // Clipboard permission denied; leave command selectable.
      }
    });
  }
}

async function fetchStarCount(url, extractCount) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout ? AbortSignal.timeout(4500) : undefined
  });
  if (!res.ok) return null;
  const data = await res.json();
  const count = extractCount(data);
  return typeof count === 'number' && Number.isFinite(count) && count > 0 ? count : null;
}

async function setupGitHubStars() {
  const badges = document.querySelectorAll('[data-github-stars]');
  if (!badges.length) return;

  const paint = (count) => {
    if (!(count > 0)) return;
    const text = count >= 1000 ? `${(count / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(count);
    for (const el of badges) {
      el.textContent = `★ ${text}`;
      el.hidden = false;
    }
  };

  let cached = null;
  try {
    cached = JSON.parse(localStorage.getItem(STARS_CACHE_KEY) || 'null');
    if (cached?.count > 0) {
      paint(cached.count);
      if (Date.now() - cached.ts < 300_000) return;
    }
  } catch {
    // Ignore cache parse issues.
  }

  const sources = [
    ['https://api.github.com/repos/Solleam/AirWall', (d) => d?.stargazers_count],
    ['https://ungh.cc/repos/Solleam/AirWall', (d) => d?.repo?.stars],
    ['https://img.shields.io/github/stars/Solleam/AirWall.json', (d) => {
      const raw = String(d?.value || '').trim().toLowerCase();
      if (/^\d+$/.test(raw)) return Number(raw);
      if (/^\d+(\.\d+)?k$/.test(raw)) return Math.round(parseFloat(raw) * 1000);
      return null;
    }]
  ];

  for (const [url, extractCount] of sources) {
    try {
      // eslint-disable-next-line no-await-in-loop
      const count = await fetchStarCount(url, extractCount);
      if (count > 0) {
        paint(count);
        try {
          localStorage.setItem(STARS_CACHE_KEY, JSON.stringify({ count, ts: Date.now() }));
        } catch {
          // Ignore cache write errors.
        }
        return;
      }
    } catch {
      // Try next star provider.
    }
  }
}

function setupRevealObserver() {
  const targets = document.querySelectorAll('[data-reveal]');
  if (!('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px' }
  );

  for (const el of targets) observer.observe(el);
}

function setupContactEmail() {
  const addr = ['airwall', 'solleam.com'].join('@');
  for (const el of document.querySelectorAll('[data-contact-email]')) {
    el.setAttribute('href', `mailto:${addr}`);
    if (el.dataset.contactEmail === 'text') {
      el.textContent = addr;
    }
  }
}

setupLanguageMemory();
setupSplitComparison();
setupStudioDemo();
setupInstallTabs();
setupCopyButtons();
setupGitHubStars();
setupContactEmail();
setupRevealObserver();
