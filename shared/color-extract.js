function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      default: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

/**
 * Extract an accessible light/dark accent pair from an uploaded wallpaper data URL.
 * Falls back cleanly to null if the image fails to decode.
 */
export function extractDominantAccent(imageSrc) {
  return new Promise((resolve) => {
    if (!imageSrc) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => {
      try {
        const size = 40;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        const buckets = new Map();
        let centerLumaSum = 0;
        let centerCount = 0;

        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const i = (y * size + x) * 4;
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];

            // Measure center hero region luminance for clock & greeting contrast adaptation
            if (x >= 8 && x <= 32 && y >= 4 && y <= 22) {
              centerLumaSum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
              centerCount++;
            }

            const { h, s, l } = rgbToHsl(r, g, b);
            if (s < 16 || l < 12 || l > 88) continue;
            const bucketKey = Math.floor(h / 18);
            const cur = buckets.get(bucketKey) || { score: 0, hSum: 0, sSum: 0, count: 0 };
            const weight = s * (1 - Math.abs(l - 50) / 60);
            cur.score += weight;
            cur.hSum += h;
            cur.sSum += s;
            cur.count += 1;
            buckets.set(bucketKey, cur);
          }
        }

        const isDarkCenter = centerCount > 0 ? (centerLumaSum / centerCount) < 152 : false;

        if (!buckets.size) {
          resolve({ light: '#0369a1', dark: '#38bdf8', isDarkCenter });
          return;
        }

        let best = null;
        for (const entry of buckets.values()) {
          if (!best || entry.score > best.score) best = entry;
        }
        const hue = Math.round(best.hSum / best.count);
        const sat = Math.min(82, Math.max(54, Math.round(best.sSum / best.count)));
        resolve({
          light: `hsl(${hue} ${sat}% 38%)`,
          dark: `hsl(${hue} ${Math.min(88, sat + 8)}% 66%)`,
          isDarkCenter
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = imageSrc;
  });
}
