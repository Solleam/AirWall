/** Pure Web Audio API synthesized ambient white-noise & soundscape mixer. */
export function mountNoise(container, ctx) {
  const { lang, showToast } = ctx;
  const zh = lang === 'zh-CN';

  const CHANNELS = [
    { id: 'rain', label: zh ? '春雨滴落' : 'Gentle Rain', defaultVol: 48 },
    { id: 'ocean', label: zh ? '海岸潮汐' : 'Ocean Waves', defaultVol: 0 },
    { id: 'fire', label: zh ? '深夜壁炉' : 'Warm Fireplace', defaultVol: 0 },
    { id: 'wind', label: zh ? '林间微风' : 'Forest Breeze', defaultVol: 25 },
    { id: 'pink', label: zh ? '粉红专注白噪' : 'Focus Pink Noise', defaultVol: 0 }
  ];

  const volumes = Object.fromEntries(CHANNELS.map((c) => [c.id, c.defaultVol]));
  let audioCtx = null;
  let playing = false;
  let channelGains = {};
  let lfoTimer = null;
  let sleepTimer = null;
  let sleepMinutes = 0;

  const wrap = document.createElement('div');
  wrap.className = 'noise-wrap';

  const top = document.createElement('div');
  top.className = 'noise-top';

  const playBtn = document.createElement('button');
  playBtn.type = 'button';
  playBtn.className = 'primary-btn';
  playBtn.textContent = zh ? '开始播放白噪音' : 'Play Soundscape';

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

  top.append(playBtn, sleepSelect);

  const list = document.createElement('div');
  list.className = 'noise-channels';

  for (const ch of CHANNELS) {
    const row = document.createElement('div');
    row.className = 'noise-row';

    const label = document.createElement('span');
    label.className = 'noise-label';
    label.textContent = ch.label;

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '100';
    slider.value = String(ch.defaultVol);

    const pct = document.createElement('span');
    pct.className = 'noise-pct';
    pct.textContent = `${ch.defaultVol}%`;

    slider.addEventListener('input', () => {
      const val = Number(slider.value);
      volumes[ch.id] = val;
      pct.textContent = `${val}%`;
      if (audioCtx && channelGains[ch.id]) {
        channelGains[ch.id].gain.setTargetAtTime((val / 100) * 0.45, audioCtx.currentTime, 0.08);
      }
    });

    row.append(label, slider, pct);
    list.appendChild(row);
  }

  wrap.append(top, list);
  container.appendChild(wrap);

  function createNoiseBuffer(ctxAudio, kind) {
    const len = ctxAudio.sampleRate * 4;
    const buffer = ctxAudio.createBuffer(1, len, ctxAudio.sampleRate);
    const data = buffer.getChannelData(0);

    if (kind === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
        b6 = white * 0.115926;
      }
    } else if (kind === 'fire') {
      let lastOut = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.025 * white) / 1.025;
        const crackle = Math.random() < 0.0009 ? (Math.random() * 0.7 - 0.35) : 0;
        data[i] = lastOut * 2.4 + crackle;
      }
    } else {
      let lastOut = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.04 * white) / 1.04;
        data[i] = lastOut * 2.1;
      }
    }
    return buffer;
  }

  function startAudio() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      showToast(zh ? '当前浏览器不支持 Web Audio' : 'Web Audio is unsupported');
      return;
    }
    audioCtx = new AudioCtx();
    channelGains = {};

    const specs = {
      rain: { kind: 'pink', filter: 'bandpass', freq: 1400, q: 0.5 },
      ocean: { kind: 'brown', filter: 'lowpass', freq: 420, q: 0.7 },
      fire: { kind: 'fire', filter: 'lowpass', freq: 950, q: 0.6 },
      wind: { kind: 'pink', filter: 'bandpass', freq: 520, q: 1.4 },
      pink: { kind: 'pink', filter: 'lowpass', freq: 2400, q: 0.4 }
    };

    const filters = {};
    for (const ch of CHANNELS) {
      const cfg = specs[ch.id];
      const src = audioCtx.createBufferSource();
      src.buffer = createNoiseBuffer(audioCtx, cfg.kind);
      src.loop = true;

      const filter = audioCtx.createBiquadFilter();
      filter.type = cfg.filter;
      filter.frequency.value = cfg.freq;
      filter.Q.value = cfg.q;

      const gain = audioCtx.createGain();
      gain.gain.value = (volumes[ch.id] / 100) * 0.45;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      src.start();

      channelGains[ch.id] = gain;
      filters[ch.id] = filter;
    }

    // Gentle modulation for ocean surf and breeze
    let phase = 0;
    lfoTimer = setInterval(() => {
      if (!audioCtx) return;
      phase += 0.15;
      const surf = 360 + Math.sin(phase * 0.6) * 210;
      const breeze = 460 + Math.cos(phase * 0.45) * 180;
      filters.ocean.frequency.setTargetAtTime(surf, audioCtx.currentTime, 0.25);
      filters.wind.frequency.setTargetAtTime(breeze, audioCtx.currentTime, 0.25);
    }, 200);

    playing = true;
    playBtn.textContent = zh ? '暂停白噪音' : 'Pause Soundscape';
  }

  function stopAudio() {
    if (lfoTimer) {
      clearInterval(lfoTimer);
      lfoTimer = null;
    }
    if (sleepTimer) {
      clearTimeout(sleepTimer);
      sleepTimer = null;
    }
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
    channelGains = {};
    playing = false;
    playBtn.textContent = zh ? '开始播放白噪音' : 'Play Soundscape';
  }

  const resetSleepTimer = () => {
    if (sleepTimer) {
      clearTimeout(sleepTimer);
      sleepTimer = null;
    }
    if (playing && sleepMinutes > 0) {
      sleepTimer = setTimeout(() => {
        stopAudio();
        showToast(zh ? '白噪音定时已到，已自动停止' : 'Sleep timer finished');
      }, sleepMinutes * 60 * 1000);
    }
  };

  playBtn.addEventListener('click', () => {
    if (playing) stopAudio();
    else {
      startAudio();
      resetSleepTimer();
    }
  });

  sleepSelect.addEventListener('change', () => {
    sleepMinutes = Number(sleepSelect.value) || 0;
    resetSleepTimer();
  });

  return {
    destroy() {
      stopAudio();
    }
  };
}
