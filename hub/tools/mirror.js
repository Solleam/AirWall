/** Front-camera Selfie Mirror utility with ring light, flip, device picker, and snapshot. */
export function mountMirror(container, ctx) {
  const { lang, showToast } = ctx;
  const zh = lang === 'zh-CN';

  let stream = null;
  let mirrored = true;
  let activeDeviceId = '';

  const wrap = document.createElement('div');
  wrap.className = 'mirror-wrap';

  const frame = document.createElement('div');
  frame.className = 'mirror-frame';

  const ring = document.createElement('div');
  ring.className = 'mirror-ring-light';

  const video = document.createElement('video');
  video.className = 'mirror-video is-mirrored';
  video.autoplay = true;
  video.playsInline = true;
  video.muted = true;

  const placeholder = document.createElement('div');
  placeholder.className = 'mirror-placeholder';

  const placeholderText = document.createElement('p');
  placeholderText.textContent = zh
    ? '点击下方「开启摄像头」即可作为前置自拍镜使用，画面仅在本地实时呈现。'
    : 'Click "Start Camera" below to preview your front camera locally as a mirror.';

  const startBtn = document.createElement('button');
  startBtn.type = 'button';
  startBtn.className = 'primary-btn';
  startBtn.textContent = zh ? '开启摄像头' : 'Start Camera';

  placeholder.append(placeholderText, startBtn);
  frame.append(video, ring, placeholder);

  const controls = document.createElement('div');
  controls.className = 'mirror-controls';

  const toggleCamBtn = document.createElement('button');
  toggleCamBtn.type = 'button';
  toggleCamBtn.className = 'ghost-btn';
  toggleCamBtn.textContent = zh ? '关闭镜头' : 'Stop Camera';
  toggleCamBtn.hidden = true;

  const flipBtn = document.createElement('button');
  flipBtn.type = 'button';
  flipBtn.className = 'ghost-btn';
  flipBtn.textContent = zh ? '镜像：开' : 'Mirror: On';

  const snapBtn = document.createElement('button');
  snapBtn.type = 'button';
  snapBtn.className = 'primary-btn';
  snapBtn.textContent = zh ? '拍照保存' : 'Take Snapshot';
  snapBtn.disabled = true;

  const deviceSelect = document.createElement('select');
  deviceSelect.className = 'select-input';
  deviceSelect.setAttribute('aria-label', zh ? '选择摄像头' : 'Select camera');
  deviceSelect.hidden = true;

  const lightGroup = document.createElement('label');
  lightGroup.className = 'mirror-slider-group';
  const lightLabel = document.createElement('span');
  lightLabel.textContent = zh ? '屏幕补光' : 'Ring Light';
  const lightRange = document.createElement('input');
  lightRange.type = 'range';
  lightRange.min = '0';
  lightRange.max = '90';
  lightRange.value = '28';
  lightGroup.append(lightLabel, lightRange);

  const applyRingLight = () => {
    const val = Number(lightRange.value) / 100;
    ring.style.setProperty('--ring-alpha', String(val));
  };
  applyRingLight();

  controls.append(toggleCamBtn, flipBtn, snapBtn, deviceSelect, lightGroup);
  wrap.append(frame, controls);
  container.appendChild(wrap);

  const stopStream = () => {
    if (stream) {
      for (const track of stream.getTracks()) {
        track.stop();
      }
      stream = null;
    }
    video.srcObject = null;
    placeholder.hidden = false;
    toggleCamBtn.hidden = true;
    snapBtn.disabled = true;
  };

  const refreshDevices = async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cams = devices.filter((d) => d.kind === 'videoinput');
      deviceSelect.replaceChildren();
      if (cams.length <= 1) {
        deviceSelect.hidden = true;
        return;
      }
      cams.forEach((cam, idx) => {
        const opt = document.createElement('option');
        opt.value = cam.deviceId;
        opt.textContent = cam.label || `${zh ? '摄像头' : 'Camera'} ${idx + 1}`;
        deviceSelect.appendChild(opt);
      });
      if (activeDeviceId) deviceSelect.value = activeDeviceId;
      deviceSelect.hidden = false;
    } catch {
      deviceSelect.hidden = true;
    }
  };

  const startCamera = async (deviceId = '') => {
    if (!navigator.mediaDevices?.getUserMedia) {
      placeholderText.textContent = zh
        ? '当前浏览器环境不支持摄像头接口。'
        : 'Camera API is unavailable in this browser context.';
      return;
    }
    stopStream();
    try {
      const videoConstraint = deviceId
        ? { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
        : { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } };
      stream = await navigator.mediaDevices.getUserMedia({ video: videoConstraint, audio: false });
      const activeTrack = stream.getVideoTracks()[0];
      activeDeviceId = activeTrack?.getSettings?.().deviceId || deviceId;
      video.srcObject = stream;
      placeholder.hidden = true;
      toggleCamBtn.hidden = false;
      snapBtn.disabled = false;
      await refreshDevices();
    } catch (err) {
      const denied = err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError';
      const notFound = err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError';
      if (denied) {
        placeholderText.textContent = zh
          ? '未获得摄像头权限，请在浏览器地址栏允许访问摄像头后重试。'
          : 'Camera permission was denied. Allow camera access in Chrome and try again.';
      } else if (notFound) {
        placeholderText.textContent = zh
          ? '未检测到可用的前置或外接摄像头。'
          : 'No camera device was detected.';
      } else {
        placeholderText.textContent = zh
          ? '摄像头正被其他应用占用或暂不可用，请重试。'
          : 'Camera is busy or unavailable right now.';
      }
      showToast(placeholderText.textContent);
    }
  };

  const takeSnapshot = () => {
    if (!stream || !video.videoWidth || !video.videoHeight) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const g = canvas.getContext('2d');
    if (mirrored) {
      g.translate(canvas.width, 0);
      g.scale(-1, 1);
    }
    g.drawImage(video, 0, 0, canvas.width, canvas.height);
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `airwall-mirror-${Date.now()}.png`;
    link.click();
    showToast(zh ? '已保存自拍照片' : 'Snapshot saved');
  };

  startBtn.addEventListener('click', () => startCamera());
  toggleCamBtn.addEventListener('click', stopStream);
  flipBtn.addEventListener('click', () => {
    mirrored = !mirrored;
    video.classList.toggle('is-mirrored', mirrored);
    flipBtn.textContent = zh
      ? `镜像：${mirrored ? '开' : '关'}`
      : `Mirror: ${mirrored ? 'On' : 'Off'}`;
  });
  lightRange.addEventListener('input', applyRingLight);
  snapBtn.addEventListener('click', takeSnapshot);
  deviceSelect.addEventListener('change', () => {
    if (deviceSelect.value) startCamera(deviceSelect.value);
  });

  return {
    destroy() {
      stopStream();
    }
  };
}
