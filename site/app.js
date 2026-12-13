(() => {
  const T = window.AIRWALL_SITE || {};
  const $ = (s) => document.querySelector(s);

  const store = {
    get(k) {
      try {
        return localStorage.getItem(k);
      } catch {
        return null;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, v);
      } catch {
        // Ignore storage quota / privacy blocks.
      }
    }
  };

  // Persist manual language switch selection
  document.querySelectorAll('a[data-lang]').forEach((a) => {
    a.addEventListener('click', () => store.set('airwall-site-lang', a.dataset.lang));
  });

  // Tab groups (installation methods, etc.)
  document.querySelectorAll('.tabs').forEach((tabs) => {
    const panels = [];
    for (let el = tabs.nextElementSibling; el && el.classList.contains('panel'); el = el.nextElementSibling) {
      panels.push(el);
    }
    tabs.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        tabs.querySelectorAll('button').forEach((x) => {
          x.setAttribute('aria-selected', x === btn ? 'true' : 'false');
        });
        panels.forEach((p) => {
          p.classList.toggle('on', p.dataset.panel === btn.dataset.tab);
        });
      });
    });
  });

  // Copy buttons
  document.querySelectorAll('.copy').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const target = document.getElementById(btn.dataset.copy);
      if (!target) return;
      const text = target.textContent;
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
        } catch {
          // Ignore legacy copy fallback errors.
        }
        ta.remove();
      }
      btn.textContent = T.copied || 'Copied';
      clearTimeout(btn._timer);
      btn._timer = setTimeout(() => {
        btn.textContent = T.copy || 'Copy';
      }, 1600);
    });
  });

  // Hero before/after smooth eased comparison wipe (Light <-> Dark)
  const compareBox = $('#compare');
  if (compareBox) {
    const divider = compareBox.querySelector('.divider');
    const replayBtn = $('.replay');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let x = 0;
    let target = 0;
    let raf = 0;
    let touched = false;

    const set = (v) => {
      x = v;
      compareBox.style.setProperty('--x', `${(x * 100).toFixed(2)}%`);
      compareBox.setAttribute('aria-valuenow', String(Math.round(x * 100)));
      if (divider) {
        divider.style.opacity = x > 0.03 && x < 0.97 ? '1' : '0';
      }
      compareBox.classList.toggle('done', x >= 0.999);
    };

    const tick = () => {
      const d = target - x;
      if (Math.abs(d) < 0.0005) {
        set(target);
        raf = 0;
        return;
      }
      set(x + d * 0.14);
      raf = requestAnimationFrame(tick);
    };

    const go = (v) => {
      target = Math.min(1, Math.max(0, v));
      if (reduced) set(target);
      else if (!raf) raf = requestAnimationFrame(tick);
    };

    const fromEvent = (e) => {
      const rect = compareBox.getBoundingClientRect();
      return (e.clientX - rect.left) / rect.width;
    };

    let tween = 0;
    let tweenUntil = 0;
    let held = null;
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    const wipe = (to, duration) => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (reduced) {
        set(to);
        target = to;
        return;
      }
      const from = x;
      const t0 = performance.now();
      const id = ++tween;
      tweenUntil = t0 + duration;
      held = null;
      const step = (now) => {
        if (id !== tween) return;
        const t = Math.min(1, (now - t0) / duration);
        set(from + (to - from) * ease(t));
        target = x;
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    const follow = (e) => {
      if (performance.now() < tweenUntil || held) {
        held = held || { x: e.clientX };
        if (Math.abs(e.clientX - held.x) < 30) return;
        held = null;
        tweenUntil = 0;
      }
      tween += 1;
      touched = true;
      go(fromEvent(e));
    };

    compareBox.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') follow(e);
    });
    compareBox.addEventListener('pointerdown', (e) => {
      tween += 1;
      tweenUntil = 0;
      held = null;
      touched = true;
      compareBox.setPointerCapture(e.pointerId);
      go(fromEvent(e));
    });
    compareBox.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' && compareBox.hasPointerCapture(e.pointerId)) {
        go(fromEvent(e));
      }
    });
    compareBox.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        tween += 1;
        touched = true;
        go(target + (e.key === 'ArrowRight' ? 0.1 : -0.1));
      }
    });

    if (replayBtn) {
      replayBtn.addEventListener('click', () => {
        touched = true;
        if (reduced) {
          set(0);
          setTimeout(() => set(1), 600);
          return;
        }
        wipe(0, 450);
        setTimeout(() => wipe(1, 2000), 700);
      });
    }

    set(0);
    if (reduced) {
      set(0.5);
    } else {
      const seen = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting) {
            seen.disconnect();
            setTimeout(() => {
              if (!touched) wipe(0.62, 1900);
            }, 550);
          }
        },
        { threshold: 0.45 }
      );
      seen.observe(compareBox);
    }
  }

  // Interactive 6-preset live theme preview stage
  const PRESET_DATA = {
    'ether-mist': {
      light: { bg: 'linear-gradient(135deg, #e0f2fe, #eef6ff, #ddd6fe)', orb1: 'rgba(56,189,248,.55)', orb2: 'rgba(129,140,248,.42)' },
      dark: { bg: 'linear-gradient(135deg, #071224, #0c2748, #1a1b4b)', orb1: 'rgba(56,189,248,.34)', orb2: 'rgba(99,102,241,.36)' }
    },
    'aurora-silk': {
      light: { bg: 'linear-gradient(135deg, #a7f3d0, #ecfdf5, #e9d5ff)', orb1: 'rgba(16,185,129,.45)', orb2: 'rgba(56,189,248,.45)' },
      dark: { bg: 'linear-gradient(135deg, #04161a, #06332f, #261447)', orb1: 'rgba(16,185,129,.34)', orb2: 'rgba(168,85,247,.28)' }
    },
    'peach-cloud': {
      light: { bg: 'linear-gradient(135deg, #fed7aa, #fff5f5, #fbcfe8)', orb1: 'rgba(251,146,60,.46)', orb2: 'rgba(244,114,182,.42)' },
      dark: { bg: 'linear-gradient(135deg, #190c18, #3b152a, #431d19)', orb1: 'rgba(244,114,182,.30)', orb2: 'rgba(251,146,60,.26)' }
    },
    'glacier-glass': {
      light: { bg: 'linear-gradient(135deg, #cbd5e1, #f1f5f9, #e0f2fe)', orb1: 'rgba(100,116,139,.30)', orb2: 'rgba(56,189,248,.36)' },
      dark: { bg: 'linear-gradient(135deg, #090d16, #152033, #0f172a)', orb1: 'rgba(96,165,250,.26)', orb2: 'rgba(56,189,248,.20)' }
    },
    'forest-dew': {
      light: { bg: 'linear-gradient(135deg, #bbf7d0, #f2f9f1, #d9f99d)', orb1: 'rgba(74,222,128,.42)', orb2: 'rgba(45,212,191,.36)' },
      dark: { bg: 'linear-gradient(135deg, #07140e, #102d1f, #0c2c2c)', orb1: 'rgba(52,211,153,.28)', orb2: 'rgba(45,212,191,.22)' }
    },
    'obsidian-air': {
      light: { bg: 'linear-gradient(135deg, #e2e8f0, #f4f4f8, #ddd6fe)', orb1: 'rgba(99,102,241,.30)', orb2: 'rgba(148,163,184,.35)' },
      dark: { bg: 'linear-gradient(135deg, #06070b, #121521, #1b1630)', orb1: 'rgba(129,140,248,.26)', orb2: 'rgba(167,139,250,.20)' }
    }
  };

  const presetCanvas = $('#preset-canvas');
  const presetPill = $('#preset-mock-pill');
  const modeBtns = document.querySelectorAll('.mode-pills button[data-mode]');
  const swatchBtns = document.querySelectorAll('.swatch-btn[data-preset]');

  if (presetCanvas && swatchBtns.length > 0) {
    let activePreset = 'ether-mist';
    let activeMode = 'dark';

    const updateStage = () => {
      const entry = PRESET_DATA[activePreset] || PRESET_DATA['ether-mist'];
      const palette = entry[activeMode] || entry.dark;
      presetCanvas.style.background = palette.bg;
      presetCanvas.style.setProperty('--stage-orb-1', palette.orb1);
      presetCanvas.style.setProperty('--stage-orb-2', palette.orb2);
      presetCanvas.style.setProperty('--stage-text', activeMode === 'light' ? '#0f172a' : '#f8fafc');
      presetCanvas.style.setProperty(
        '--stage-glass',
        activeMode === 'light' ? 'rgba(255, 255, 255, 0.65)' : 'rgba(15, 23, 42, 0.56)'
      );
      presetCanvas.style.setProperty(
        '--stage-border',
        activeMode === 'light' ? 'rgba(255, 255, 255, 0.78)' : 'rgba(255, 255, 255, 0.18)'
      );

      modeBtns.forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === activeMode ? 'true' : 'false'));
      swatchBtns.forEach((b) => {
        const selected = b.dataset.preset === activePreset;
        b.setAttribute('aria-pressed', selected ? 'true' : 'false');
        if (selected && presetPill) {
          presetPill.textContent = b.dataset.label || activePreset;
        }
      });
    };

    modeBtns.forEach((b) => {
      b.addEventListener('click', () => {
        activeMode = b.dataset.mode;
        updateStage();
      });
    });

    swatchBtns.forEach((b) => {
      b.addEventListener('click', () => {
        activePreset = b.dataset.preset;
        updateStage();
      });
    });

    updateStage();
  }

  // GitHub stars badge (async/await, cached 1h)
  (async () => {
    const spans = document.querySelectorAll('.stars');
    if (spans.length === 0) return;

    const show = (n) => {
      if (!(n > 0)) return;
      const short = n < 1000 ? String(n) : `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
      const label = T.stars ? T.stars(n) : `${n} GitHub stars`;
      spans.forEach((s) => {
        s.textContent = `★ ${short}`;
        s.title = label;
        s.setAttribute('aria-label', label);
        s.hidden = false;
      });
    };

    let cached = null;
    try {
      cached = JSON.parse(store.get('airwall-stars'));
    } catch {
      cached = null;
    }
    if (cached) show(cached.n);
    if (cached && Date.now() - cached.t < 3600e3) return;

    try {
      const res = await fetch('https://api.github.com/repos/Solleam/AirWall', {
        signal: AbortSignal.timeout ? AbortSignal.timeout(5000) : undefined
      });
      if (!res.ok) return;
      const json = await res.json();
      if (json && json.stargazers_count > 0) {
        store.set('airwall-stars', JSON.stringify({ n: json.stargazers_count, t: Date.now() }));
        show(json.stargazers_count);
      }
    } catch {
      // Leave GitHub links plain when offline or rate-limited.
    }
  })();

  // Scroll-reveal observer
  const io =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                entry.target.classList.add('in');
                io.unobserve(entry.target);
              }
            });
          },
          { rootMargin: '0px 0px -10% 0px' }
        )
      : null;

  document.querySelectorAll('.reveal').forEach((el) => {
    if (io) io.observe(el);
    else el.classList.add('in');
  });
})();
