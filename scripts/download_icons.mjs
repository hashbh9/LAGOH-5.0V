import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve('public/icons/apps');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

const SOURCES = [
  { id: 'whatsapp', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/whatsapp.png' },
  { id: 'telegram', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/telegram.png' },
  { id: 'instagram', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/instagram.png' },
  { id: 'tiktok', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/tiktok.png' },
  { id: 'snapchat', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/snapchat.png' },
  { id: 'x_twitter', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/twitter.png' },
  { id: 'twitter', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/twitter.png' },
  { id: 'x', url: 'https://cdn.simpleicons.org/x/000000.svg' },
  { id: 'youtube', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/youtube.png' },
  { id: 'facebook', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/facebook.png' },
  { id: 'gmail', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/gmail.png' },
  { id: 'google', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/google.png' },
  { id: 'netflix', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/netflix.png' },
  { id: 'spotify', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/spotify.png' },
  { id: 'apple', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/apple.png' },
  { id: 'microsoft', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/microsoft.png' },
  { id: 'amazon', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/amazon.png' },
  { id: 'chatgpt', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/openai.png' },
  { id: 'openai', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/openai.png' },
  { id: 'claude', url: 'https://cdn.simpleicons.org/anthropic/D97757.svg' },
  { id: 'binance', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/binance.png' },
  { id: 'paypal', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/paypal.png' },
  { id: 'discord', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/discord.png' },
  { id: 'zoom', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/zoom.png' },
  { id: 'linkedin', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/linkedin.png' },
  { id: 'pinterest', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/pinterest.png' },
  { id: 'reddit', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/reddit.png' },
  { id: 'github', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/github.png' },
  { id: 'uber', url: 'https://cdn.simpleicons.org/uber/000000.svg' },
  { id: 'steam', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/steam.png' },
  { id: 'twitch', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/twitch.png' },
  { id: 'soundcloud', url: 'https://cdn.simpleicons.org/soundcloud/FF3300.svg' },
  { id: 'teams', url: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/microsoft-teams.png' },
];

async function download() {
  for (const item of SOURCES) {
    const isSvg = item.url.endsWith('.svg');
    const ext = isSvg ? 'svg' : 'png';
    const filePath = path.join(outDir, `${item.id}.${ext}`);
    try {
      const res = await fetch(item.url);
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        fs.writeFileSync(filePath, buf);
        console.log(`Saved: ${item.id}.${ext} (${buf.length} bytes)`);
      } else {
        console.warn(`Failed ${item.id}: status ${res.status}`);
      }
    } catch (err) {
      console.error(`Error downloading ${item.id}:`, err.message);
    }
  }

  // Generate clean SVG for noon, stcpay, urpay, alrajhi
  const noonSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="22" fill="#FEEE00"/>
  <circle cx="50" cy="50" r="28" fill="#1E1E1E"/>
  <circle cx="50" cy="50" r="16" fill="#FEEE00"/>
  <circle cx="50" cy="38" r="6" fill="#1E1E1E"/>
</svg>`;
  fs.writeFileSync(path.join(outDir, 'noon.svg'), noonSvg);
  console.log('Generated noon.svg');

  const stcpaySvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="22" fill="#4F008C"/>
  <path d="M28 62c0-10 8-18 18-18 7 0 13 4 16 10l-9 5c-2-3-4-5-7-5-5 0-8 4-8 8s3 8 8 8c3 0 5-2 7-5l9 5c-3 6-9 10-16 10-10 0-18-8-18-18z" fill="#FF375F"/>
  <rect x="58" y="28" width="12" height="44" rx="6" fill="#FFFFFF"/>
</svg>`;
  fs.writeFileSync(path.join(outDir, 'stcpay.svg'), stcpaySvg);
  console.log('Generated stcpay.svg');

  const urpaySvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="22" fill="#001B44"/>
  <circle cx="40" cy="50" r="20" fill="none" stroke="#00C48C" stroke-width="8"/>
  <circle cx="60" cy="50" r="20" fill="none" stroke="#00B4D8" stroke-width="8"/>
</svg>`;
  fs.writeFileSync(path.join(outDir, 'urpay.svg'), urpaySvg);
  console.log('Generated urpay.svg');

  const alrajhiSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="22" fill="#002D72"/>
  <rect x="30" y="30" width="16" height="16" transform="rotate(45 38 38)" fill="#0077CC"/>
  <rect x="52" y="30" width="16" height="16" transform="rotate(45 60 38)" fill="#0077CC"/>
  <rect x="30" y="52" width="16" height="16" transform="rotate(45 38 60)" fill="#0077CC"/>
  <rect x="52" y="52" width="16" height="16" transform="rotate(45 60 60)" fill="#0077CC"/>
</svg>`;
  fs.writeFileSync(path.join(outDir, 'alrajhi.svg'), alrajhiSvg);
  console.log('Generated alrajhi.svg');
}

download();
