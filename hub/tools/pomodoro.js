/** Minimal Pomodoro focus timer with soft Web Audio chime. */
export function mountPomodoro(container, ctx) {
  const { lang, showToast } = ctx;
  const zh = lang === 'zh-CN';

  const MODES = [
    { id: 'focus', label: zh ? '专注 25m' : 'Focus 25m', seconds: 25 * 60 },
    { id: 'short', label: zh ? '短休 5m' : 'Short 5m', seconds: 5 * 60 },
    { id: 'long', label: zh ? '长休 15m' : 'Long 15m', seconds: 15 * 60 }
  ];

  let activeMode = MODES[0];
  let remaining = activeMode.seconds;
  let running = false;
  let timer = null;
  let completed = 0;

  const wrap = document.createElement('div');
  wrap.className = 'pomo-wrap';

  const modesRow = document.createElement('div');
  modesRow.className = 'pomo-modes';

  const clockEl = document.createElement('div');
  clockEl.className = 'pomo-clock';

  const controls = document.createElement('div');
  controls.className = 'pomo-controls';

  const startBtn = document.createElement('button');
  startBtn.type = 'button';
  startBtn.className = 'primary-btn';

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'ghost-btn';
  resetBtn.textContent = zh ? '重置' : 'Reset';

  const countHint = document.createElement('p');
  countHint.className = 'game-hint';

  controls.append(startBtn, resetBtn);
  wrap.append(modesRow, clockEl, controls, countHint);
  container.appendChild(wrap);

  function chime() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      const a = new AudioCtx();
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, a.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, a.currentTime + 0.18);
      gain.gain.setValueAtTime(0.14, a.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.8);
      osc.connect(gain);
      gain.connect(a.destination);
      osc.start();
      osc.stop(a.currentTime + 0.82);
      setTimeout(() => a.close().catch(() => {}), 900);
    } catch {
      // Ignore audio restrictions.
    }
  }

  const render = () => {
    const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
    const ss = String(remaining % 60).padStart(2, '0');
    clockEl.textContent = `${mm}:${ss}`;
    startBtn.textContent = running ? (zh ? '暂停' : 'Pause') : (zh ? '开始计时' : 'Start');
    countHint.textContent = zh ? `本次已完成专注轮次：${completed}` : `Completed focus sessions: ${completed}`;
  };

  const stopTimer = () => {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    running = false;
  };

  const modeBtns = MODES.map((m) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pomo-mode-btn' + (m.id === activeMode.id ? ' is-active' : '');
    btn.textContent = m.label;
    btn.addEventListener('click', () => {
      stopTimer();
      activeMode = m;
      remaining = m.seconds;
      modeBtns.forEach((b, idx) => b.classList.toggle('is-active', MODES[idx].id === m.id));
      render();
    });
    modesRow.appendChild(btn);
    return btn;
  });

  startBtn.addEventListener('click', () => {
    if (running) {
      stopTimer();
      render();
      return;
    }
    running = true;
    render();
    timer = setInterval(() => {
      if (remaining > 0) {
        remaining--;
        render();
        return;
      }
      stopTimer();
      if (activeMode.id === 'focus') completed++;
      chime();
      showToast(zh ? `${activeMode.label} 已完成` : `${activeMode.label} complete`);
      remaining = activeMode.seconds;
      render();
    }, 1000);
  });

  resetBtn.addEventListener('click', () => {
    stopTimer();
    remaining = activeMode.seconds;
    render();
  });

  render();

  return {
    destroy() {
      stopTimer();
    }
  };
}
