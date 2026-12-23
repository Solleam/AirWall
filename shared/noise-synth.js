export const NOISE_CHANNELS = [
  { id: 'rain', labelZh: '春雨滴落', labelEn: 'Gentle Rain', defaultVol: 48 },
  { id: 'ocean', labelZh: '海岸潮汐', labelEn: 'Ocean Waves', defaultVol: 0 },
  { id: 'fire', labelZh: '深夜壁炉', labelEn: 'Warm Fireplace', defaultVol: 0 },
  { id: 'wind', labelZh: '林间微风', labelEn: 'Forest Breeze', defaultVol: 25 },
  { id: 'pink', labelZh: '粉红专注白噪', labelEn: 'Focus Pink Noise', defaultVol: 0 }
];

export const NOISE_STATE_KEY = 'airwall_noise_state';

function createNoiseBuffer(audioCtx, kind) {
  const len = audioCtx.sampleRate * 4;
  const buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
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

/** Shared Web Audio synthesizer used by both the Offscreen Audio player and in-page fallback. */
export function createNoiseEngine() {
  let audioCtx = null;
  let channelGains = {};
  let lfoTimer = null;

  const specs = {
    rain: { kind: 'pink', filter: 'bandpass', freq: 1400, q: 0.5 },
    ocean: { kind: 'brown', filter: 'lowpass', freq: 420, q: 0.7 },
    fire: { kind: 'fire', filter: 'lowpass', freq: 950, q: 0.6 },
    wind: { kind: 'pink', filter: 'bandpass', freq: 520, q: 1.4 },
    pink: { kind: 'pink', filter: 'lowpass', freq: 2400, q: 0.4 }
  };

  function setVolumes(volumes) {
    if (!audioCtx) return;
    for (const ch of NOISE_CHANNELS) {
      const gain = channelGains[ch.id];
      if (!gain) continue;
      const v = Number(volumes?.[ch.id] ?? ch.defaultVol);
      gain.gain.setTargetAtTime((Math.max(0, Math.min(100, v)) / 100) * 0.45, audioCtx.currentTime, 0.08);
    }
  }

  function start(volumes) {
    stop();
    const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioCtx) return false;
    audioCtx = new AudioCtx();
    channelGains = {};
    const filters = {};

    for (const ch of NOISE_CHANNELS) {
      const cfg = specs[ch.id];
      const src = audioCtx.createBufferSource();
      src.buffer = createNoiseBuffer(audioCtx, cfg.kind);
      src.loop = true;

      const filter = audioCtx.createBiquadFilter();
      filter.type = cfg.filter;
      filter.frequency.value = cfg.freq;
      filter.Q.value = cfg.q;

      const gain = audioCtx.createGain();
      const v = Number(volumes?.[ch.id] ?? ch.defaultVol);
      gain.gain.value = (Math.max(0, Math.min(100, v)) / 100) * 0.45;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      src.start();

      channelGains[ch.id] = gain;
      filters[ch.id] = filter;
    }

    let phase = 0;
    lfoTimer = setInterval(() => {
      if (!audioCtx) return;
      phase += 0.15;
      filters.ocean.frequency.setTargetAtTime(360 + Math.sin(phase * 0.6) * 210, audioCtx.currentTime, 0.25);
      filters.wind.frequency.setTargetAtTime(460 + Math.cos(phase * 0.45) * 180, audioCtx.currentTime, 0.25);
    }, 200);
    return true;
  }

  function stop() {
    if (lfoTimer) {
      clearInterval(lfoTimer);
      lfoTimer = null;
    }
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
    channelGains = {};
  }

  return {
    start,
    setVolumes,
    stop,
    isPlaying: () => Boolean(audioCtx)
  };
}
