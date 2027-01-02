import { createNoiseEngine, NOISE_CHANNELS, NOISE_STATE_KEY } from '../../shared/noise-synth.js';
import { readHubData, writeHubData } from './storage.js';

/** Background-persistent White Noise mixer via Chrome Offscreen Audio with in-page fallback. */
export async function mountNoise(container, ctx) {
  const { lang, showToast } = ctx;
  const zh = lang === 'zh-CN';

  const saved = (await readHubData(NOISE_STATE_KEY, null)) || {};
  const volumes = Object.fromEntries(
    NOISE_CHANNELS.map((c) => [c.id, Number(saved?.volumes?.[c.id] ?? c.defaultVol)])
  );
  let playing = Boolean(saved?.playing);
  let sleepMinutes = Number(saved?.sleepMinutes) || 0;

  const fallbackEngine = createNoiseEngine();
  let sleepTimer = null;
  let volumeTimer = null;
  const sliders = {};

  const canUseOffscreen = Boolean(globalThis.chrome?.runtime?.sendMessage && globalThis.chrome?.offscreen);

  const sendNoiseCmd = (payload) =>
    new Promise((resolve) => {
      if (!canUseOffscreen) {
        resolve({ ok: false });
        return;
      }
      try {
        chrome.runtime.sendMessage({ type: 'airwall-noise-control', ...payload }, (reply) => {
          if (globalThis.chrome?.runtime?.lastError) resolve({ ok: false });
          else resolve(reply || { ok: false });
        });
      } catch {
        resolve({ ok: false });
      }
    });

  const wrap = document.createElement('div');
  wrap.className = 'noise-wrap';

  const top = document.createElement('div');
  top.className = 'noise-top';

  const playBtn = document.createElement('button');
  playBtn.type = 'button';
  playBtn.className = 'primary-btn';

  const sleepSelect = document.createElement('select');
  sleepSelect.className = 'select-input';
  for (const mins of [0, 15, 30, 60]) {
    const opt = document.createElement('option');
    opt.value = String(mins);
    opt.textContent = mins === 0
      ? (zh ? '定时关闭：不限制' : 'Sleep Timer: Off')
      : (zh ? `${mins} 分钟后停止` : `Stop in ${mins}m`);
    sleepSelect.appendChild(opt);
  }
  sleepSelect.value = String(sleepMinutes);

  const persistHint = document.createElement('p');
  persistHint.className = 'game-hint';
  persistHint.textContent = canUseOffscreen
    ? (zh ? '已开启后台常驻音轨：切回新标签页也会持续播放，随时可顶部停播。' : 'Background playback persists across tabs via Offscreen audio.')
    : (zh ? '实时 Web Audio 合成声景，支持多轨独立混音。' : 'Real-time synthesized Web Audio soundscape.');

  top.append(playBtn, sleepSelect);

  const list = document.createElement('div');
  list.className = 'noise-channels';

  for (const ch of NOISE_CHANNELS) {
    const row = document.createElement('div');
    row.className = 'noise-row';

    const label = document.createElement('span');
    label.className = 'noise-label';
    label.textContent = zh ? ch.labelZh : ch.labelEn;

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '100';
    slider.value = String(volumes[ch.id]);

    const pct = document.createElement('span');
    pct.className = 'noise-pct';
    pct.textContent = `${volumes[ch.id]}%`;

    slider.addEventListener('input', () => {
      const val = Number(slider.value);
      volumes[ch.id] = val;
      pct.textContent = `${val}%`;
      if (canUseOffscreen) {
        if (volumeTimer) clearTimeout(volumeTimer);
        volumeTimer = setTimeout(() => {
          sendNoiseCmd({ action: 'volumes', volumes });
        }, 70);
      } else {
        fallbackEngine.setVolumes(volumes);
        writeHubData(NOISE_STATE_KEY, { playing, volumes, sleepMinutes });
      }
    });
    sliders[ch.id] = { slider, pct };

    row.append(label, slider, pct);
    list.appendChild(row);
  }

  wrap.append(top, list, persistHint);
  container.appendChild(wrap);

  const updatePlayBtn = () => {
    playBtn.textContent = playing
      ? (zh ? '暂停白噪音' : 'Pause Soundscape')
      : (zh ? '开始播放白噪音' : 'Play Soundscape');
  };

  const resetLocalSleep = () => {
    if (sleepTimer) {
      clearTimeout(sleepTimer);
      sleepTimer = null;
    }
    if (playing && !canUseOffscreen && sleepMinutes > 0) {
      sleepTimer = setTimeout(() => {
        fallbackEngine.stop();
        playing = false;
        writeHubData(NOISE_STATE_KEY, { playing: false, volumes, sleepMinutes: 0 });
        updatePlayBtn();
        showToast(zh ? '白噪音定时已到，已自动停止' : 'Sleep timer finished');
      }, sleepMinutes * 60 * 1000);
    }
  };

  playBtn.addEventListener('click', async () => {
    if (playing) {
      if (canUseOffscreen) {
        await sendNoiseCmd({ action: 'stop', volumes });
      } else {
        fallbackEngine.stop();
      }
      playing = false;
      await writeHubData(NOISE_STATE_KEY, { playing: false, volumes, sleepMinutes });
      updatePlayBtn();
      return;
    }

    if (canUseOffscreen) {
      const res = await sendNoiseCmd({ action: 'start', volumes, sleepMinutes });
      if (res.ok) {
        playing = true;
        updatePlayBtn();
        return;
      }
    }
    if (!fallbackEngine.start(volumes)) {
      showToast(zh ? '当前浏览器不支持 Web Audio' : 'Web Audio is unsupported');
      return;
    }
    playing = true;
    await writeHubData(NOISE_STATE_KEY, { playing: true, volumes, sleepMinutes });
    resetLocalSleep();
    updatePlayBtn();
  });

  sleepSelect.addEventListener('change', async () => {
    sleepMinutes = Number(sleepSelect.value) || 0;
    if (playing && canUseOffscreen) {
      await sendNoiseCmd({ action: 'start', volumes, sleepMinutes });
    } else {
      await writeHubData(NOISE_STATE_KEY, { playing, volumes, sleepMinutes });
      resetLocalSleep();
    }
  });

  const onStorageChanged = (changes, area) => {
    if (area !== 'local' || !changes[NOISE_STATE_KEY]?.newValue) return;
    const next = changes[NOISE_STATE_KEY].newValue;
    playing = Boolean(next.playing);
    sleepMinutes = Number(next.sleepMinutes) || 0;
    sleepSelect.value = String(sleepMinutes);
    if (next.volumes && typeof next.volumes === 'object') {
      for (const ch of NOISE_CHANNELS) {
        if (ch.id in next.volumes && sliders[ch.id]) {
          const val = Number(next.volumes[ch.id]) || 0;
          volumes[ch.id] = val;
          sliders[ch.id].slider.value = String(val);
          sliders[ch.id].pct.textContent = `${val}%`;
        }
      }
    }
    updatePlayBtn();
  };
  globalThis.chrome?.storage?.onChanged?.addListener(onStorageChanged);

  updatePlayBtn();

  return {
    destroy() {
      if (sleepTimer) clearTimeout(sleepTimer);
      if (volumeTimer) clearTimeout(volumeTimer);
      globalThis.chrome?.storage?.onChanged?.removeListener(onStorageChanged);
      fallbackEngine.stop();
    }
  };
}
