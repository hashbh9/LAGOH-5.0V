import React, { useState } from 'react';
import { AppleEmoji } from './AppleEmoji';

export interface BrandIconProps {
  id: string;
  className?: string;
}

const KNOWN_BRANDS = new Set([
  'whatsapp', 'telegram', 'instagram', 'tiktok', 'snapchat', 'x_twitter', 'twitter', 'x',
  'youtube', 'facebook', 'gmail', 'google', 'netflix', 'spotify', 'apple', 'microsoft',
  'amazon', 'chatgpt', 'openai', 'claude', 'binance', 'paypal', 'discord', 'zoom',
  'linkedin', 'pinterest', 'reddit', 'github', 'uber', 'noon', 'stcpay', 'urpay',
  'alrajhi', 'steam', 'twitch', 'soundcloud', 'teams'
]);

// High-resolution local colored app icons bundled directly inside the application files
const LOCAL_BRAND_IMAGE_URLS: Record<string, string> = {
  whatsapp: '/icons/apps/whatsapp.png',
  telegram: '/icons/apps/telegram.png',
  instagram: '/icons/apps/instagram.png',
  tiktok: '/icons/apps/tiktok.png',
  snapchat: '/icons/apps/snapchat.png',
  x_twitter: '/icons/apps/x_twitter.png',
  twitter: '/icons/apps/twitter.png',
  x: '/icons/apps/x.svg',
  youtube: '/icons/apps/youtube.png',
  facebook: '/icons/apps/facebook.png',
  gmail: '/icons/apps/gmail.png',
  google: '/icons/apps/google.png',
  netflix: '/icons/apps/netflix.png',
  spotify: '/icons/apps/spotify.png',
  apple: '/icons/apps/apple.png',
  microsoft: '/icons/apps/microsoft.png',
  amazon: '/icons/apps/amazon.png',
  chatgpt: '/icons/apps/chatgpt.png',
  openai: '/icons/apps/openai.png',
  claude: '/icons/apps/claude.svg',
  binance: '/icons/apps/binance.svg',
  paypal: '/icons/apps/paypal.png',
  discord: '/icons/apps/discord.png',
  zoom: '/icons/apps/zoom.png',
  linkedin: '/icons/apps/linkedin.png',
  pinterest: '/icons/apps/pinterest.png',
  reddit: '/icons/apps/reddit.png',
  github: '/icons/apps/github.png',
  uber: '/icons/apps/uber.svg',
  noon: '/icons/apps/noon.svg',
  stcpay: '/icons/apps/stcpay.svg',
  urpay: '/icons/apps/urpay.svg',
  alrajhi: '/icons/apps/alrajhi.svg',
  steam: '/icons/apps/steam.png',
  twitch: '/icons/apps/twitch.png',
  soundcloud: '/icons/apps/soundcloud.svg',
  teams: '/icons/apps/teams.png',
};

export const isBrandIcon = (id: string): boolean => {
  if (!id) return false;
  return KNOWN_BRANDS.has(id.toLowerCase().trim());
};

export const BrandIcon: React.FC<BrandIconProps> = ({ id, className = "w-5 h-5" }) => {
  const cleanId = id ? id.toLowerCase().trim() : '';
  const [hasError, setHasError] = useState(false);

  const localIconUrl = LOCAL_BRAND_IMAGE_URLS[cleanId];

  // 1. Primary: High-resolution official image stored locally inside application files
  if (localIconUrl && !hasError) {
    return (
      <img
        src={localIconUrl}
        alt={cleanId}
        loading="eager"
        onError={() => setHasError(true)}
        className={`${className} object-contain inline-block select-none shrink-0`}
      />
    );
  }

  // Beautiful Vector / SVG fallbacks
  switch (cleanId) {
    case 'whatsapp':
      return (
        <svg className={`${className} text-emerald-500`} viewBox="0 0 24 24" fill="currentColor">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
        </svg>
      );
    case 'telegram':
      return (
        <svg className={`${className} text-sky-400`} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z"/>
        </svg>
      );
    case 'instagram':
      return (
        <svg className={`${className} text-pink-500`} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
        </svg>
      );
    case 'tiktok':
      return (
        <svg className={`${className} text-cyan-400`} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.98-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.67 2.58-4.8 1.46-1.13 3.32-1.66 5.17-1.46.01 1.43.01 2.85.01 4.28-1.05-.19-2.15.12-2.92.83-.78.7-1.14 1.82-1.02 2.86.11.96.72 1.81 1.58 2.24.87.43 1.92.39 2.76-.11.84-.5 1.37-1.41 1.43-2.39.04-3.88.02-7.76.03-11.64 0-1.68 0-3.36 0-5.04z"/>
        </svg>
      );
    case 'snapchat':
      return (
        <svg className={`${className} text-yellow-300`} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12.001 0C8.361 0 5.674 2.81 5.674 6.326c0 1.25.433 2.797.807 3.905l-.018.01c-.482.261-1.084.606-1.64 1.058-.61.496-.948.972-.948 1.54 0 .393.181.722.56.96.223.14.478.228.758.261l.05.006c-.025.263-.098.548-.258.857-.278.536-.783.896-1.503 1.07-.369.088-.539.294-.539.52 0 .28.272.502.825.68 1.341.431 3.25.334 4.542.146.43-.063.851-.125 1.258-.125.337 0 .66.046 1.01.142.92.253 2.015.86 2.383 1.897.053.151.135.25.247.25.112 0 .194-.099.247-.25.368-1.037 1.463-1.644 2.383-1.897.35-.096.673-.142 1.01-.142.407 0 .828.062 1.258.125 1.292.188 3.201.285 4.542-.146.553-.178.825-.4.825-.68 0-.226-.17-.432-.539-.52-.72-.174-1.225-.534-1.503-1.07-.16-.309-.233-.594-.258-.857l.05-.006c.28-.033.535-.121.758-.261.379-.238.56-.567.56-.96 0-.568-.338-1.044-.948-1.54-.556-.452-1.158-.797-1.64-1.058l-.018-.01c.374-1.108.807-2.655.807-3.905C18.328 2.81 15.641 0 12.001 0z"/>
        </svg>
      );
    case 'x_twitter':
    case 'twitter':
    case 'x':
      return (
        <svg className={`${className} text-slate-100`} viewBox="0 0 24 24" fill="currentColor">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
        </svg>
      );
    case 'youtube':
      return (
        <svg className={`${className} text-rose-500`} viewBox="0 0 24 24" fill="currentColor">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
        </svg>
      );
    case 'facebook':
      return (
        <svg className={`${className} text-blue-500`} viewBox="0 0 24 24" fill="currentColor">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
        </svg>
      );
    case 'noon':
      return (
        <div className={`${className} rounded-full bg-amber-400 text-slate-900 font-extrabold flex items-center justify-center text-[10px]`}>
          N
        </div>
      );
    case 'stcpay':
      return (
        <div className={`${className} rounded-lg bg-[#4f008c] text-white font-bold flex items-center justify-center text-[9px]`}>
          stc
        </div>
      );
    case 'urpay':
      return (
        <div className={`${className} rounded-lg bg-[#00b4d8] text-white font-bold flex items-center justify-center text-[8px]`}>
          ur
        </div>
      );
    case 'alrajhi':
      return (
        <div className={`${className} rounded-lg bg-[#002f6c] text-white font-bold flex items-center justify-center text-[9px]`}>
          RJ
        </div>
      );
    default:
      return (
        <AppleEmoji emoji={id} className={className} />
      );
  }
};
