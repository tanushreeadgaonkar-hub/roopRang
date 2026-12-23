/**
 * Client-side studio background removal and compression pipeline.
 * Runs fully in the browser (free, private, instant) before saving to Firestore.
 * Uses border-seeded color-distance flood fill with soft edge feathering,
 * then composites onto a clean off-white studio backing and compresses under 240 KB.
 */

const MAX_STORE_DIMENSION = 640;
const MAX_DATA_URL_LENGTH = 250000;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image file.'));
    img.src = src;
  });
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

function colorDist(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr * 0.299 + dg * dg * 0.587 + db * db * 0.114);
}

/**
 * Produces a resized original data URL (for AI analysis) and a clean studio cutout data URL.
 */
export async function processGarmentImage(
  sourceDataUrl: string,
  tolerance = 28
): Promise<{
  originalPreview: string;
  cutoutPreview: string;
  mimeType: string;
}> {
  const img = await loadImage(sourceDataUrl);
  const scale = Math.min(1, MAX_STORE_DIMENSION / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  // Canvas 1: original resized image
  const origCanvas = document.createElement('canvas');
  origCanvas.width = width;
  origCanvas.height = height;
  const origCtx = origCanvas.getContext('2d');
  if (!origCtx) {
    throw new Error('Canvas context unavailable.');
  }
  origCtx.fillStyle = '#FFFFFF';
  origCtx.fillRect(0, 0, width, height);
  origCtx.drawImage(img, 0, 0, width, height);

  const originalPreview = compressCanvas(origCanvas, MAX_DATA_URL_LENGTH);

  // Canvas 2: border-seeded background removal cutout
  const workCanvas = document.createElement('canvas');
  workCanvas.width = width;
  workCanvas.height = height;
  const workCtx = workCanvas.getContext('2d');
  if (!workCtx) {
    return { originalPreview, cutoutPreview: originalPreview, mimeType: 'image/jpeg' };
  }
  workCtx.drawImage(img, 0, 0, width, height);
  const imageData = workCtx.getImageData(0, 0, width, height);
  const data = imageData.data;

  // Sample average color from 4 corners
  const corners = [
    [2, 2],
    [width - 3, 2],
    [2, height - 3],
    [width - 3, height - 3],
  ];
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let count = 0;
  for (const [cx, cy] of corners) {
    if (cx >= 0 && cy >= 0 && cx < width && cy < height) {
      const idx = (cy * width + cx) * 4;
      sumR += data[idx];
      sumG += data[idx + 1];
      sumB += data[idx + 2];
      count++;
    }
  }
  const bgR = count ? sumR / count : 255;
  const bgG = count ? sumG / count : 255;
  const bgB = count ? sumB / count : 255;

  // Flood fill from perimeter pixels matching the background sample
  const totalPixels = width * height;
  const visited = new Uint8Array(totalPixels);
  const removed = new Uint8Array(totalPixels);
  const stack: number[] = [];

  const pushIfBg = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const pos = y * width + x;
    if (visited[pos]) return;
    visited[pos] = 1;
    const i = pos * 4;
    const dist = colorDist(data[i], data[i + 1], data[i + 2], bgR, bgG, bgB);
    if (dist <= tolerance) {
      removed[pos] = 1;
      stack.push(pos);
    }
  };

  for (let x = 0; x < width; x++) {
    pushIfBg(x, 0);
    pushIfBg(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    pushIfBg(0, y);
    pushIfBg(width - 1, y);
  }

  let cursor = 0;
  while (cursor < stack.length) {
    const pos = stack[cursor++];
    const x = pos % width;
    const y = (pos - x) / width;
    pushIfBg(x + 1, y);
    pushIfBg(x - 1, y);
    pushIfBg(x, y + 1);
    pushIfBg(x, y - 1);
  }

  // Paint removed pixels as clean studio off-white (#F4F3EF) with gentle feathering
  for (let pos = 0; pos < totalPixels; pos++) {
    const i = pos * 4;
    if (removed[pos]) {
      data[i] = 244;
      data[i + 1] = 243;
      data[i + 2] = 239;
      data[i + 3] = 255;
    } else {
      const x = pos % width;
      const y = (pos - x) / width;
      const nearRemoved =
        (x > 0 && removed[pos - 1]) ||
        (x < width - 1 && removed[pos + 1]) ||
        (y > 0 && removed[pos - width]) ||
        (y < height - 1 && removed[pos + width]);
      if (nearRemoved) {
        data[i] = Math.round(data[i] * 0.65 + 244 * 0.35);
        data[i + 1] = Math.round(data[i + 1] * 0.65 + 243 * 0.35);
        data[i + 2] = Math.round(data[i + 2] * 0.65 + 239 * 0.35);
      }
    }
  }

  workCtx.putImageData(imageData, 0, 0);
  const cutoutPreview = compressCanvas(workCanvas, MAX_DATA_URL_LENGTH);

  return {
    originalPreview,
    cutoutPreview,
    mimeType: 'image/jpeg',
  };
}

function compressCanvas(canvas: HTMLCanvasElement, maxLength: number): string {
  let quality = 0.82;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  while (dataUrl.length > maxLength && quality > 0.35) {
    quality -= 0.1;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }
  if (dataUrl.length > maxLength) {
    const shrink = document.createElement('canvas');
    shrink.width = Math.max(1, Math.round(canvas.width * 0.75));
    shrink.height = Math.max(1, Math.round(canvas.height * 0.75));
    const ctx = shrink.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#F4F3EF';
      ctx.fillRect(0, 0, shrink.width, shrink.height);
      ctx.drawImage(canvas, 0, 0, shrink.width, shrink.height);
      dataUrl = shrink.toDataURL('image/jpeg', 0.68);
    }
  }
  return dataUrl;
}
