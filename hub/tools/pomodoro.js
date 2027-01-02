import {
  computeRemainingSeconds,
  normalizePomoState,
  POMO_MODES,
  POMO_STATE_KEY,
  readPomoState,
  writePomoState
} from '../../shared/pomo-state.js';

/** Persistent Pomodoro focus timer synchronized with the New Tab live status pill. */
export async function mountPomodoro(container, ctx) {
  const { lang, showToast } = ctx;
  const zh = lang === 'zh-CN';

  const MODE_META = [
    { id: 'focus', label: zh ? '专注 25m' : 'Focus 25m', seconds: POMO_MODES.focus.seconds },
    { id: 'short', label: zh ? '短休 5m' : 'Short 5m', seconds: POMO_MODES.short.seconds },
    { id: 'long', label: zh ? '长休 15m' : 'Long 15m', seconds: POMO_MODES.long.seconds }
  ];

  let state = await readPomoState();
  let remaining = computeRemainingSeconds(state);
  if (state.running && remaining <= 0) {
    const completed = state.mode === 'focus' ? state.completed + 1 : state.completed;
    state = await writePomoState({
      ...state,
      running: false,
      endAt: 0,
      remainingSec: POMO_MODES[state.mode].seconds,
      completed
    });
    remaining = state.remainingSec;
  }

  let tickTimer = null;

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
    startBtn.textContent = state.running ? (zh ? '暂停' : 'Pause') : (zh ? '开始计时' : 'Start');
    countHint.textContent = zh
      ? `已完成专注轮次：${state.completed} · 切回新标签页左上角会显示实时倒计时`
      : `Completed: ${state.completed} · Live countdown also shows on New Tab`;
  };

  const stopLoop = () => {
    if (tickTimer) {
      clearInterval(tickTimer);
      tickTimer = null;
    }
  };

  const startLoop = () => {
    stopLoop();
    tickTimer = setInterval(async () => {
      remaining = computeRemainingSeconds(state);
      if (remaining > 0) {
        render();
        return;
      }
      stopLoop();
      const meta = MODE_META.find((m) => m.id === state.mode) || MODE_META[0];
      const completed = state.mode === 'focus' ? state.completed + 1 : state.completed;
      state = await writePomoState({
        mode: state.mode,
        running: false,
        endAt: 0,
        remainingSec: meta.seconds,
        completed
      });
      remaining = state.remainingSec;
      chime();
      showToast(zh ? `${meta.label} 已完成` : `${meta.label} complete`);
      render();
    }, 500);
  };

  const modeBtns = MODE_META.map((m) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pomo-mode-btn' + (m.id === state.mode ? ' is-active' : '');
    btn.textContent = m.label;
    btn.addEventListener('click', async () => {
      stopLoop();
      state = await writePomoState({
        mode: m.id,
        running: false,
        endAt: 0,
        remainingSec: m.seconds,
        completed: state.completed
      });
      remaining = m.seconds;
      modeBtns.forEach((b, idx) => b.classList.toggle('is-active', MODE_META[idx].id === m.id));
      render();
    });
    modesRow.appendChild(btn);
    return btn;
  });

  startBtn.addEventListener('click', async () => {
    if (state.running) {
      stopLoop();
      remaining = computeRemainingSeconds(state);
      state = await writePomoState({
        ...state,
        running: false,
        endAt: 0,
        remainingSec: remaining
      });
      render();
      return;
    }
    const endAt = Date.now() + remaining * 1000;
    state = await writePomoState({
      ...state,
      running: true,
      endAt,
      remainingSec: remaining
    });
    render();
    startLoop();
  });

  resetBtn.addEventListener('click', async () => {
    stopLoop();
    const defSec = POMO_MODES[state.mode].seconds;
    state = await writePomoState({
      ...state,
      running: false,
      endAt: 0,
      remainingSec: defSec
    });
    remaining = defSec;
    render();
  });

  const onStorageChanged = (changes, area) => {
    if (area !== 'local' || !changes[POMO_STATE_KEY]?.newValue) return;
    state = normalizePomoState(changes[POMO_STATE_KEY].newValue);
    remaining = computeRemainingSeconds(state);
    modeBtns.forEach((b, idx) => b.classList.toggle('is-active', MODE_META[idx].id === state.mode));
    if (state.running) startLoop();
    else stopLoop();
    render();
  };
  globalThis.chrome?.storage?.onChanged?.addListener(onStorageChanged);

  render();
  if (state.running) startLoop();

  return {
    destroy() {
      stopLoop();
      globalThis.chrome?.storage?.onChanged?.removeListener(onStorageChanged);
    }
  };
}
