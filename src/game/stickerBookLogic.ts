export type WallpaperFormatId = 'auto' | 'phone' | 'tablet' | 'pc';

export interface WallpaperFormatSpec {
  id: WallpaperFormatId;
  label: string;
  deviceType: 'phone' | 'tablet' | 'pc';
  width: number;
  height: number;
  aspectRatio: number;
  ratioLabel: string;
}

export interface CoverCropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export function detectDeviceFormat(
  screenWidth: number,
  screenHeight: number
): 'phone' | 'tablet' | 'pc' {
  const w = Math.max(1, screenWidth);
  const h = Math.max(1, screenHeight);
  const minDim = Math.min(w, h);
  const maxDim = Math.max(w, h);

  if (minDim < 600 || (w < h && minDim <= 768)) {
    return 'phone';
  }
  if (maxDim <= 1180 || (minDim >= 600 && minDim <= 900 && w / h < 1.45)) {
    return 'tablet';
  }
  return 'pc';
}

export function resolveWallpaperSpec(
  formatId: WallpaperFormatId,
  screenWidth = 1440,
  screenHeight = 900
): WallpaperFormatSpec {
  if (formatId === 'phone') {
    return {
      id: 'phone',
      label: 'Phone',
      deviceType: 'phone',
      width: 1080,
      height: 1920,
      aspectRatio: 1080 / 1920,
      ratioLabel: '9:16',
    };
  }
  if (formatId === 'tablet') {
    return {
      id: 'tablet',
      label: 'Tablet',
      deviceType: 'tablet',
      width: 2048,
      height: 1536,
      aspectRatio: 4 / 3,
      ratioLabel: '4:3',
    };
  }
  if (formatId === 'pc') {
    return {
      id: 'pc',
      label: 'PC',
      deviceType: 'pc',
      width: 1920,
      height: 1080,
      aspectRatio: 16 / 9,
      ratioLabel: '16:9',
    };
  }

  // 'auto' — fit exact current screen aspect ratio at crisp wallpaper resolution
  const safeW = Math.max(320, Math.round(screenWidth));
  const safeH = Math.max(320, Math.round(screenHeight));
  const ratio = safeW / safeH;
  const longEdge = 1920;

  let width: number;
  let height: number;
  if (ratio >= 1) {
    width = longEdge;
    height = Math.max(720, Math.round((longEdge / ratio) / 2) * 2);
  } else {
    height = longEdge;
    width = Math.max(720, Math.round((longEdge * ratio) / 2) * 2);
  }

  const deviceType = detectDeviceFormat(safeW, safeH);
  const deviceWord =
    deviceType === 'phone' ? 'Phone' : deviceType === 'tablet' ? 'Tablet' : 'PC';

  return {
    id: 'auto',
    label: `This Screen (${deviceWord})`,
    deviceType,
    width,
    height,
    aspectRatio: width / height,
    ratioLabel: `${safeW}×${safeH}`,
  };
}

export function computeCoverCrop(
  srcWidth: number,
  srcHeight: number,
  dstWidth: number,
  dstHeight: number
): CoverCropRect {
  const sw0 = Math.max(1, srcWidth);
  const sh0 = Math.max(1, srcHeight);
  const srcAspect = sw0 / sh0;
  const dstAspect = Math.max(0.05, dstWidth / Math.max(1, dstHeight));

  if (srcAspect > dstAspect) {
    // Source is wider than target -> crop left & right evenly
    const sw = Math.round(sh0 * dstAspect);
    const sx = Math.round((sw0 - sw) / 2);
    return { sx, sy: 0, sw, sh: sh0 };
  }

  // Source is taller than target -> crop top & bottom evenly
  const sh = Math.round(sw0 / dstAspect);
  const sy = Math.round((sh0 - sh) / 2);
  return { sx: 0, sy, sw: sw0, sh };
}

export function getStickerCanvasPlacement(
  xPct: number,
  yPct: number,
  canvasWidth: number,
  canvasHeight: number,
  scale = 1
): { cx: number; cy: number; diameter: number } {
  const minSide = Math.min(canvasWidth, canvasHeight);
  const baseDiameter = Math.max(110, Math.round(minSide * 0.19));
  return {
    cx: (Math.max(4, Math.min(96, xPct)) / 100) * canvasWidth,
    cy: (Math.max(6, Math.min(94, yPct)) / 100) * canvasHeight,
    diameter: Math.round(baseDiameter * Math.max(0.6, Math.min(1.6, scale))),
  };
}

export function resolvePersonMaskSelection(
  labels: string[],
  maskCount: number
): { maskIndex: number; invert: boolean } {
  const safeCount = Math.max(1, maskCount);
  const normalized = labels.map((l) => l.trim().toLowerCase());

  const personIdx = normalized.findIndex((l) =>
    /(person|selfie|foreground|body|human)/i.test(l)
  );
  if (personIdx >= 0 && personIdx < safeCount) {
    return { maskIndex: personIdx, invert: false };
  }

  const bgIdx = normalized.findIndex((l) => /background/i.test(l));
  if (safeCount >= 2 && bgIdx >= 0) {
    return { maskIndex: bgIdx === 0 ? 1 : 0, invert: false };
  }
  if (safeCount === 1 && bgIdx === 0) {
    return { maskIndex: 0, invert: true };
  }

  return { maskIndex: 0, invert: false };
}

