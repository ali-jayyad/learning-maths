import { FilesetResolver, ImageSegmenter } from '@mediapipe/tasks-vision';
import { resolvePersonMaskSelection } from '../game/stickerBookLogic';
import { resolveAppUrl } from './assetUrl';

export type SelfieStickerStyle = 'storybook' | 'classic' | 'sparkle';

export interface SegmentedPersonData {
  /** Cropped source RGBA pixels around the detected person */
  sourceImageData: ImageData;
  /** Cropped 0..255 foreground alpha mask matching sourceImageData dimensions */
  alphaMask: Uint8ClampedArray;
  width: number;
  height: number;
  coveragePct: number;
}

let segmenterPromise: Promise<ImageSegmenter> | null = null;

async function getSelfieSegmenter(): Promise<ImageSegmenter> {
  if (!segmenterPromise) {
    segmenterPromise = (async () => {
      const wasmPath = resolveAppUrl('mediapipe/wasm');
      const modelPath = resolveAppUrl('mediapipe/selfie_segmenter.tflite');
      const vision = await FilesetResolver.forVisionTasks(wasmPath);

      try {
        return await ImageSegmenter.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: modelPath,
            delegate: 'GPU',
          },
          runningMode: 'IMAGE',
          outputCategoryMask: false,
          outputConfidenceMasks: true,
        });
      } catch {
        return await ImageSegmenter.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: modelPath,
            delegate: 'CPU',
          },
          runningMode: 'IMAGE',
          outputCategoryMask: false,
          outputConfidenceMasks: true,
        });
      }
    })().catch((err) => {
      segmenterPromise = null;
      throw err;
    });
  }
  return segmenterPromise;
}

export async function preloadSelfieSegmenter(): Promise<void> {
  try {
    await getSelfieSegmenter();
  } catch {
    // Will surface cleanly when user captures/picks a photo
  }
}

function getSourceDimensions(
  source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement
): { w: number; h: number } {
  if (source instanceof HTMLVideoElement) {
    return {
      w: source.videoWidth || 640,
      h: source.videoHeight || 480,
    };
  }
  if (source instanceof HTMLImageElement) {
    return {
      w: source.naturalWidth || source.width || 512,
      h: source.naturalHeight || source.height || 512,
    };
  }
  return { w: source.width || 512, h: source.height || 512 };
}

function sampleMaskBilinear(
  maskData: Float32Array,
  maskW: number,
  maskH: number,
  x: number,
  y: number,
  targetW: number,
  targetH: number
): number {
  const gx = (x / Math.max(1, targetW - 1)) * Math.max(0, maskW - 1);
  const gy = (y / Math.max(1, targetH - 1)) * Math.max(0, maskH - 1);
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const x1 = Math.min(maskW - 1, x0 + 1);
  const y1 = Math.min(maskH - 1, y0 + 1);
  const tx = gx - x0;
  const ty = gy - y0;

  const v00 = maskData[y0 * maskW + x0] ?? 0;
  const v10 = maskData[y0 * maskW + x1] ?? 0;
  const v01 = maskData[y1 * maskW + x0] ?? 0;
  const v11 = maskData[y1 * maskW + x1] ?? 0;

  const top = v00 + (v10 - v00) * tx;
  const bot = v01 + (v11 - v01) * tx;
  return top + (bot - top) * ty;
}

function smoothAlphaMask(
  alpha: Uint8ClampedArray,
  w: number,
  h: number
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          const weight = dx === 0 && dy === 0 ? 4 : dx === 0 || dy === 0 ? 2 : 1;
          sum += alpha[ny * w + nx] * weight;
          count += weight;
        }
      }
      out[y * w + x] = Math.round(sum / count);
    }
  }
  return out;
}

export async function segmentPersonFromSource(
  source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
  mirror = false
): Promise<SegmentedPersonData> {
  const { w: rawW, h: rawH } = getSourceDimensions(source);
  const maxDim = 512;
  const scale = Math.min(1, maxDim / Math.max(rawW, rawH));
  const workW = Math.max(64, Math.round(rawW * scale));
  const workH = Math.max(64, Math.round(rawH * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = workW;
  workCanvas.height = workH;
  const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Could not initialize image canvas.');
  }

  ctx.save();
  if (mirror) {
    ctx.translate(workW, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, 0, 0, workW, workH);
  ctx.restore();

  const segmenter = await getSelfieSegmenter();
  const result = segmenter.segment(workCanvas);

  try {
    const masks = result.confidenceMasks;
    if (!masks || masks.length === 0) {
      throw new Error('NO_PERSON_DETECTED');
    }

    const labels =
      typeof segmenter.getLabels === 'function' ? segmenter.getLabels() : [];
    const { maskIndex, invert: invertMask } = resolvePersonMaskSelection(
      labels,
      masks.length
    );
    const personMask = masks[maskIndex] ?? masks[0];
    const maskW = personMask.width;
    const maskH = personMask.height;
    const rawFloats = personMask.getAsFloat32Array();

    const rawAlpha = new Uint8ClampedArray(workW * workH);
    let foregroundPixels = 0;

    for (let y = 0; y < workH; y++) {
      for (let x = 0; x < workW; x++) {
        let prob = sampleMaskBilinear(rawFloats, maskW, maskH, x, y, workW, workH);
        if (invertMask) prob = 1 - prob;
        // Soft S-curve around 0.48 so hair/shoulders stay crisp and background goes cleanly to 0
        const t = Math.max(0, Math.min(1, (prob - 0.38) / 0.3));
        const smoothT = t * t * (3 - 2 * t);
        const a = Math.round(smoothT * 255);
        rawAlpha[y * workW + x] = a;
        if (a > 110) foregroundPixels += 1;
      }
    }

    const coveragePct = (foregroundPixels / (workW * workH)) * 100;
    if (coveragePct < 1.5) {
      throw new Error('NO_PERSON_DETECTED');
    }

    const smoothedAlpha = smoothAlphaMask(rawAlpha, workW, workH);

    // Find tight bounding box of the person cutout
    let minX = workW;
    let minY = workH;
    let maxX = 0;
    let maxY = 0;
    for (let y = 0; y < workH; y++) {
      for (let x = 0; x < workW; x++) {
        if (smoothedAlpha[y * workW + x] > 42) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }

    const padX = Math.round((maxX - minX + 1) * 0.08) + 8;
    const padY = Math.round((maxY - minY + 1) * 0.08) + 8;
    const cropX = Math.max(0, minX - padX);
    const cropY = Math.max(0, minY - padY);
    const cropR = Math.min(workW - 1, maxX + padX);
    const cropB = Math.min(workH - 1, maxY + padY);
    const cropW = Math.max(24, cropR - cropX + 1);
    const cropH = Math.max(24, cropB - cropY + 1);

    const fullData = ctx.getImageData(cropX, cropY, cropW, cropH);
    const croppedAlpha = new Uint8ClampedArray(cropW * cropH);
    for (let y = 0; y < cropH; y++) {
      for (let x = 0; x < cropW; x++) {
        croppedAlpha[y * cropW + x] = smoothedAlpha[(cropY + y) * workW + (cropX + x)];
      }
    }

    return {
      sourceImageData: fullData,
      alphaMask: croppedAlpha,
      width: cropW,
      height: cropH,
      coveragePct: Math.round(coveragePct),
    };
  } finally {
    result.close();
  }
}

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

function applyStickerLookToPixels(
  src: ImageData,
  alphaMask: Uint8ClampedArray,
  style: SelfieStickerStyle
): ImageData {
  const out = new ImageData(src.width, src.height);
  const s = src.data;
  const d = out.data;

  for (let i = 0, p = 0; p < alphaMask.length; p++, i += 4) {
    const a = alphaMask[p];
    if (a <= 12) {
      d[i] = 0;
      d[i + 1] = 0;
      d[i + 2] = 0;
      d[i + 3] = 0;
      continue;
    }

    let r = s[i];
    let g = s[i + 1];
    let b = s[i + 2];

    if (style === 'storybook') {
      // Warm sunlit brightness + gentle storybook illustration palette quantization + vibrancy
      const avg = (r + g + b) / 3;
      const sat = 1.24;
      r = avg + (r - avg) * sat;
      g = avg + (g - avg) * sat;
      b = avg + (b - avg) * sat;

      // Lift shadows softly & add warm golden highlight
      r = r * 0.96 + 14;
      g = g * 0.95 + 11;
      b = b * 0.92 + 7;

      // Soft posterization blend (60% smooth cel-shaded tone, 40% natural detail)
      const step = 20;
      const qr = Math.round(r / step) * step;
      const qg = Math.round(g / step) * step;
      const qb = Math.round(b / step) * step;
      r = r * 0.55 + qr * 0.45;
      g = g * 0.55 + qg * 0.45;
      b = b * 0.55 + qb * 0.45;
    } else if (style === 'sparkle') {
      const avg = (r + g + b) / 3;
      const sat = 1.38;
      r = avg + (r - avg) * sat + 10;
      g = avg + (g - avg) * sat + 6;
      b = avg + (b - avg) * sat + 12;
      const step = 24;
      r = r * 0.5 + Math.round(r / step) * step * 0.5;
      g = g * 0.5 + Math.round(g / step) * step * 0.5;
      b = b * 0.5 + Math.round(b / step) * step * 0.5;
    } else {
      // Classic bright cutout
      const avg = (r + g + b) / 3;
      const sat = 1.1;
      r = avg + (r - avg) * sat + 4;
      g = avg + (g - avg) * sat + 4;
      b = avg + (b - avg) * sat + 3;
    }

    d[i] = clampByte(r);
    d[i + 1] = clampByte(g);
    d[i + 2] = clampByte(b);
    d[i + 3] = a;
  }

  return out;
}

function drawFourPointSparkle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  fill: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.34;
    const angle = (i * Math.PI) / 4;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(1.5, radius * 0.22);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function renderStyledStickerDataUrl(
  segmented: SegmentedPersonData,
  style: SelfieStickerStyle = 'storybook',
  maxSize = 320
): string {
  // 1. Apply storybook/classic/sparkle look onto cutout pixels
  const styledData = applyStickerLookToPixels(
    segmented.sourceImageData,
    segmented.alphaMask,
    style
  );

  const personCanvas = document.createElement('canvas');
  personCanvas.width = segmented.width;
  personCanvas.height = segmented.height;
  const pCtx = personCanvas.getContext('2d');
  if (!pCtx) throw new Error('Canvas unavailable');
  pCtx.putImageData(styledData, 0, 0);

  // 2. Fit person inside square sticker canvas leaving room for crisp white die-cut outline
  const borderPad = Math.round(maxSize * 0.085);
  const avail = maxSize - borderPad * 2;
  const fitScale = Math.min(avail / segmented.width, avail / segmented.height);
  const drawW = Math.max(16, Math.round(segmented.width * fitScale));
  const drawH = Math.max(16, Math.round(segmented.height * fitScale));
  const drawX = Math.round((maxSize - drawW) / 2);
  const drawY = Math.round((maxSize - drawH) / 2);

  // Build pure-white silhouette canvas for die-cut border
  const whiteCanvas = document.createElement('canvas');
  whiteCanvas.width = maxSize;
  whiteCanvas.height = maxSize;
  const wCtx = whiteCanvas.getContext('2d');
  if (!wCtx) throw new Error('Canvas unavailable');
  wCtx.drawImage(personCanvas, drawX, drawY, drawW, drawH);
  wCtx.globalCompositeOperation = 'source-in';
  wCtx.fillStyle = '#FFFFFF';
  wCtx.fillRect(0, 0, maxSize, maxSize);
  wCtx.globalCompositeOperation = 'source-over';

  // Build dilated die-cut white vinyl outline by radial stamping
  const outlineCanvas = document.createElement('canvas');
  outlineCanvas.width = maxSize;
  outlineCanvas.height = maxSize;
  const oCtx = outlineCanvas.getContext('2d', { willReadFrequently: true });
  if (!oCtx) throw new Error('Canvas unavailable');

  const thickness = Math.max(6, Math.round(maxSize * 0.028));
  const steps = 16;
  for (let r = thickness; r >= 2; r -= Math.max(2, Math.floor(thickness / 3))) {
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      oCtx.drawImage(
        whiteCanvas,
        Math.round(Math.cos(a) * r),
        Math.round(Math.sin(a) * r)
      );
    }
  }
  oCtx.drawImage(whiteCanvas, 0, 0);

  // Harden alpha on outline so edge looks crisp like a printed die-cut vinyl sticker
  const oImg = oCtx.getImageData(0, 0, maxSize, maxSize);
  const od = oImg.data;
  for (let i = 0; i < od.length; i += 4) {
    if (od[i + 3] > 60) {
      od[i] = 255;
      od[i + 1] = 255;
      od[i + 2] = 255;
      od[i + 3] = 255;
    } else {
      od[i + 3] = 0;
    }
  }
  oCtx.putImageData(oImg, 0, 0);

  // 3. Final transparent sticker composite (NO background!)
  const outCanvas = document.createElement('canvas');
  outCanvas.width = maxSize;
  outCanvas.height = maxSize;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  // Subtle sticker drop shadow
  ctx.save();
  ctx.shadowColor = style === 'sparkle' ? 'rgba(245, 158, 11, 0.42)' : 'rgba(74, 48, 24, 0.25)';
  ctx.shadowBlur = Math.round(maxSize * 0.032);
  ctx.shadowOffsetY = Math.round(maxSize * 0.015);
  ctx.drawImage(outlineCanvas, 0, 0);
  ctx.restore();

  // Draw crisp person cutout right inside the white die-cut edge
  ctx.drawImage(personCanvas, drawX, drawY, drawW, drawH);

  // Add cheerful golden sparkles around edge when Sparkle Pop finish is chosen
  if (style === 'sparkle') {
    drawFourPointSparkle(ctx, maxSize * 0.16, maxSize * 0.2, maxSize * 0.055, '#FACC15');
    drawFourPointSparkle(ctx, maxSize * 0.84, maxSize * 0.26, maxSize * 0.048, '#F472B6');
    drawFourPointSparkle(ctx, maxSize * 0.8, maxSize * 0.8, maxSize * 0.042, '#38BDF8');
  }

  return outCanvas.toDataURL('image/png');
}

export function loadImageFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Could not decode the selected image.'));
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}
