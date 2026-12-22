import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ANIMALS,
  ASSETS,
  EXTRA_STICKERS,
  NatureStickerIcon,
  STICKERS,
  ThemeId,
  THEMES,
} from '../game/catalog';
import { PlayerProgress } from '../game/mathLogic';
import {
  computeCoverCrop,
  getStickerCanvasPlacement,
  resolveWallpaperSpec,
  WallpaperFormatId,
} from '../game/stickerBookLogic';
import { NatureStickerSvg, StickerIconSvg } from '../components/StorybookArt';

function loadImageUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
    img.src = url;
  });
}

function builtInStickerToSvgImage(
  icon: (typeof STICKERS)[number]['icon']
): Promise<HTMLImageElement> {
  const markup = renderToStaticMarkup(
    React.createElement(StickerIconSvg, { icon, className: 'w-64 h-64' })
  );
  // Ensure explicit xmlns & size so Chromium Canvas draws the inline SVG crisply
  const normalized = markup.replace(
    '<svg ',
    '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" '
  );
  const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(normalized)}`;
  return loadImageUrl(encoded);
}

function natureStickerToSvgImage(
  icon: NatureStickerIcon
): Promise<HTMLImageElement> {
  const markup = renderToStaticMarkup(
    React.createElement(NatureStickerSvg, { icon, className: 'w-64 h-64' })
  );
  const normalized = markup.replace(
    '<svg ',
    '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" '
  );
  const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(normalized)}`;
  return loadImageUrl(encoded);
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export interface ExportWallpaperOptions {
  progress: PlayerProgress;
  kidName: string;
  theme: ThemeId;
  formatId: WallpaperFormatId;
  screenWidth: number;
  screenHeight: number;
  includeAchievementBanner?: boolean;
}

export async function exportStickerBookWallpaper({
  progress,
  kidName,
  theme,
  formatId,
  screenWidth,
  screenHeight,
  includeAchievementBanner = true,
}: ExportWallpaperOptions): Promise<{ filename: string; width: number; height: number }> {
  const spec = resolveWallpaperSpec(formatId, screenWidth, screenHeight);
  const canvas = document.createElement('canvas');
  canvas.width = spec.width;
  canvas.height = spec.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize wallpaper canvas.');
  }

  // 1. Draw watercolor meadow scene with cover crop matching CSS preview
  try {
    const bg = await loadImageUrl(ASSETS.stickerScene);
    const crop = computeCoverCrop(
      bg.naturalWidth || bg.width,
      bg.naturalHeight || bg.height,
      spec.width,
      spec.height
    );
    ctx.drawImage(
      bg,
      crop.sx,
      crop.sy,
      crop.sw,
      crop.sh,
      0,
      0,
      spec.width,
      spec.height
    );
  } catch {
    const grad = ctx.createLinearGradient(0, 0, 0, spec.height);
    grad.addColorStop(0, THEMES[theme].softBg);
    grad.addColorStop(1, '#DDF3C8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, spec.width, spec.height);
  }

  // 2. Draw all placed stickers (both built-in SVG stickers & custom selfie cutouts)
  for (const placed of progress.placedStickers) {
    const { cx, cy, diameter } = getStickerCanvasPlacement(
      placed.x,
      placed.y,
      spec.width,
      spec.height,
      placed.scale
    );

    const custom = progress.customStickers.find((c) => c.id === placed.id);
    if (custom) {
      try {
        const img = await loadImageUrl(custom.dataUrl);
        const selfieBox = diameter * 1.18;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((placed.rotation * Math.PI) / 180);
        ctx.shadowColor = 'rgba(74, 48, 24, 0.28)';
        ctx.shadowBlur = Math.round(diameter * 0.14);
        ctx.shadowOffsetY = Math.round(diameter * 0.06);
        ctx.drawImage(img, -selfieBox / 2, -selfieBox / 2, selfieBox, selfieBox);
        ctx.restore();
      } catch {
        // Skip broken custom sticker gracefully
      }
      continue;
    }

    const extra = EXTRA_STICKERS.find((s) => s.id === placed.id);
    if (extra) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((placed.rotation * Math.PI) / 180);

      const radius = diameter / 2;
      const borderWidth = Math.max(5, Math.round(diameter * 0.065));
      ctx.save();
      ctx.shadowColor = 'rgba(74, 48, 24, 0.22)';
      ctx.shadowBlur = Math.round(diameter * 0.14);
      ctx.shadowOffsetY = Math.round(diameter * 0.06);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = extra.category === 'character' ? '#FFFDF8' : extra.bgHex;
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.lineWidth = borderWidth;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      if (extra.category === 'character') {
        try {
          const charImg = await loadImageUrl(ANIMALS[extra.animalId].image);
          const innerR = Math.max(10, radius - borderWidth * 0.45);
          ctx.save();
          ctx.beginPath();
          ctx.arc(0, 0, innerR, 0, Math.PI * 2);
          ctx.clip();
          const drawSize = innerR * 1.95;
          ctx.drawImage(charImg, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
          ctx.restore();
        } catch {
          // Ignore individual character image load failure
        }
      } else {
        try {
          const iconImg = await natureStickerToSvgImage(extra.natureIcon);
          const iconSize = diameter * 0.72;
          ctx.drawImage(iconImg, -iconSize / 2, -iconSize / 2, iconSize, iconSize);
        } catch {
          // Ignore individual SVG rasterize failure
        }
      }
      ctx.restore();
      continue;
    }

    const builtIn = STICKERS.find((s) => s.id === placed.id);
    if (!builtIn) continue;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((placed.rotation * Math.PI) / 180);

    const radius = diameter / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(74, 48, 24, 0.22)';
    ctx.shadowBlur = Math.round(diameter * 0.14);
    ctx.shadowOffsetY = Math.round(diameter * 0.06);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = builtIn.bgHex;
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(5, Math.round(diameter * 0.065));
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    try {
      const iconImg = await builtInStickerToSvgImage(builtIn.icon);
      const iconSize = diameter * 0.7;
      ctx.drawImage(iconImg, -iconSize / 2, -iconSize / 2, iconSize, iconSize);
    } catch {
      // Ignore individual SVG rasterize failure
    }
    ctx.restore();
  }

  // 3. Achievement Ribbon Banner (optional)
  if (includeAchievementBanner) {
    const activeTheme = THEMES[theme];
    const minSide = Math.min(spec.width, spec.height);
    const fontSize = Math.max(22, Math.round(minSide * 0.032));
    const badgeText = `${kidName}'s Sunny Paws Achievement  ·  ★ ${progress.stars} Stars  ·  ${progress.unlockedBadgeIds.length} Badges`;

    ctx.save();
    ctx.font = `700 ${fontSize}px Fredoka, Nunito, sans-serif`;
    const measured = ctx.measureText(badgeText).width;
    const padX = Math.round(fontSize * 1.15);
    const pillW = Math.min(spec.width - 48, measured + padX * 2);
    const pillH = Math.round(fontSize * 2.1);
    const pillX = Math.round((spec.width - pillW) / 2);
    const pillY = Math.round(spec.height - pillH - Math.max(28, spec.height * 0.035));

    ctx.shadowColor = 'rgba(74, 48, 24, 0.22)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = 'rgba(255, 253, 248, 0.94)';
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.lineWidth = Math.max(3, Math.round(fontSize * 0.14));
    ctx.strokeStyle = activeTheme.accentHex;
    ctx.stroke();

    ctx.fillStyle = activeTheme.inkHex;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, spec.width / 2, pillY + pillH / 2 + 1, pillW - padX);
    ctx.restore();
  }

  // 4. Download crisp PNG
  const slug =
    kidName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'sunny-kid';
  const filename = `${slug}-sunny-paws-wallpaper-${spec.id}-${spec.width}x${spec.height}.png`;

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png')
  );
  const url = blob ? URL.createObjectURL(blob) : canvas.toDataURL('image/png');

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();

  if (blob) {
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  return { filename, width: spec.width, height: spec.height };
}
