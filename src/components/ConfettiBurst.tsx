import React, { useMemo } from 'react';
import { ThemeId, THEMES } from '../game/catalog';

export function ConfettiBurst({
  activeKey,
  theme = 'boy',
}: {
  activeKey: number;
  theme?: ThemeId;
}) {
  const pieces = useMemo(() => {
    if (activeKey <= 0) return [];
    const palette = THEMES[theme].confetti;
    return Array.from({ length: 28 }, (_, i) => ({
      id: `${activeKey}-${i}`,
      left: (i * 3.6 + ((activeKey * 13) % 10)) % 98,
      color: palette[i % palette.length],
      delay: (i % 7) * 0.05,
      dur: 1.4 + (i % 5) * 0.18,
      drift: (i % 2 === 0 ? 1 : -1) * (20 + (i % 4) * 18),
      size: 10 + (i % 3) * 4,
      round: i % 3 === 0,
    }));
  }, [activeKey, theme]);

  if (!pieces.length) return null;

  return (
    <div
      className="fixed inset-0 pointer-events-none z-50 overflow-hidden"
      aria-hidden="true"
    >
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece absolute top-0 block"
          style={
            {
              left: `${p.left}%`,
              width: `${p.size}px`,
              height: p.round ? `${p.size}px` : `${p.size * 0.65}px`,
              borderRadius: p.round ? '9999px' : '4px',
              backgroundColor: p.color,
              animationDelay: `${p.delay}s`,
              '--dur': `${p.dur}s`,
              '--drift-x': `${p.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
