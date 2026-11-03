import React from 'react';
import { getLocalAppleEmojiCoords } from '../utils/localEmojiFallback';

interface AppleEmojiProps {
  emoji?: string;
  x?: number;
  y?: number;
  className?: string;
  size?: number;
  alt?: string;
}

export function emojiToUnifiedHex(emoji: string): string {
  if (!emoji) return '';
  const trimmed = emoji.trim();
  const codePoints: string[] = [];
  for (let i = 0; i < trimmed.length; i++) {
    const cp = trimmed.codePointAt(i);
    if (cp !== undefined) {
      codePoints.push(cp.toString(16).toLowerCase());
      if (cp > 0xffff) i++;
    }
  }
  return codePoints.join('-');
}

export const AppleEmoji: React.FC<AppleEmojiProps> = ({
  emoji,
  x,
  y,
  className = "w-5 h-5",
  size,
  alt
}) => {
  const cleanEmoji = emoji ? emoji.trim() : '';

  // 1. Primary: Local official Apple emoji spritesheet bundled directly inside the app (/apple-emoji.png)
  let sheetX = x;
  let sheetY = y;

  if ((sheetX === undefined || sheetY === undefined) && cleanEmoji) {
    const coords = getLocalAppleEmojiCoords(cleanEmoji);
    if (coords) {
      [sheetX, sheetY] = coords;
    }
  }

  if (sheetX !== undefined && sheetY !== undefined && sheetX >= 0 && sheetY >= 0) {
    const posX = (sheetX / 61) * 100;
    const posY = (sheetY / 61) * 100;

    const style: React.CSSProperties = {
      backgroundImage: "url('/apple-emoji.png')",
      backgroundSize: '6200% 6200%',
      backgroundPosition: `${posX}% ${posY}%`,
      backgroundRepeat: 'no-repeat',
      display: 'inline-block',
      flexShrink: 0,
      imageRendering: 'auto',
      ...(size ? { width: `${size}px`, height: `${size}px` } : {})
    };

    return (
      <span
        role="img"
        aria-label={alt || cleanEmoji || 'emoji'}
        className={`${className} inline-block select-none align-middle shrink-0`}
        style={style}
      />
    );
  }

  // 2. Pure offline native unicode text fallback (No remote CDN calls)
  return (
    <span
      role="img"
      aria-label={alt || cleanEmoji || 'emoji'}
      className={`inline-flex items-center justify-center select-none ${className}`}
      style={size ? { fontSize: `${size * 0.85}px` } : undefined}
    >
      {cleanEmoji || '📱'}
    </span>
  );
};
