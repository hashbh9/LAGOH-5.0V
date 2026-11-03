import { EMOJI_TO_APPLE_COORDS } from '../data/appleEmojis';

/**
 * 100% Offline Local Emoji Coordinate Resolver
 * Extracts coordinates from local bundled data without any remote CDN calls.
 */
export function getLocalAppleEmojiCoords(emoji: string): [number, number] | null {
  if (!emoji) return null;
  const clean = emoji.trim();

  // Direct lookup
  if (Object.prototype.hasOwnProperty.call(EMOJI_TO_APPLE_COORDS, clean)) {
    const coords = EMOJI_TO_APPLE_COORDS[clean];
    if (Array.isArray(coords) && coords.length === 2) return coords as [number, number];
  }

  // Lookup without variation selector \uFE0F
  const withoutFE0F = clean.replace(/\uFE0F/g, '');
  if (Object.prototype.hasOwnProperty.call(EMOJI_TO_APPLE_COORDS, withoutFE0F)) {
    const coords = EMOJI_TO_APPLE_COORDS[withoutFE0F];
    if (Array.isArray(coords) && coords.length === 2) return coords as [number, number];
  }

  // Lookup with variation selector \uFE0F
  const withFE0F = clean + '\uFE0F';
  if (Object.prototype.hasOwnProperty.call(EMOJI_TO_APPLE_COORDS, withFE0F)) {
    const coords = EMOJI_TO_APPLE_COORDS[withFE0F];
    if (Array.isArray(coords) && coords.length === 2) return coords as [number, number];
  }

  return null;
}
