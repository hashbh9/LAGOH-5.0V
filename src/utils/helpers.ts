/**
 * General helper functions for Lagoh application.
 */

export function getTimestamp(): string {
  const d = new Date();
  let hours = d.getHours();
  let minutes: string | number = d.getMinutes();
  const ampm = hours >= 12 ? 'م' : 'ص';
  hours = hours % 12;
  hours = hours ? hours : 12;
  minutes = minutes < 10 ? '0' + minutes : minutes;
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} - ${hours}:${minutes} ${ampm}`;
}

export function escapeHTML(str: string | number | undefined | null): string {
  if (str == null) return '';
  return str
    .toString()
    .replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m] || m));
}

export function copyToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}

function fallbackCopy(text: string): boolean {
  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-9999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    return successful;
  } catch (err) {
    return false;
  }
}

export function generatePassword(
  length = 16,
  opts: { upper?: boolean; lower?: boolean; numbers?: boolean; symbols?: boolean; excludeSimilar?: boolean } = {
    upper: true,
    lower: true,
    numbers: true,
    symbols: true,
    excludeSimilar: false,
  }
): string {
  let upperChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let lowerChars = 'abcdefghijklmnopqrstuvwxyz';
  let numberChars = '0123456789';
  let symbolChars = '!@#$%^&*()_+~|}{[]:;?><,./-=';

  if (opts.excludeSimilar) {
    upperChars = upperChars.replace(/[OI]/g, '');
    lowerChars = lowerChars.replace(/[lo]/g, '');
    numberChars = numberChars.replace(/[01]/g, '');
    symbolChars = symbolChars.replace(/[|]/g, '');
  }

  let chars = '';
  if (opts.upper !== false) chars += upperChars;
  if (opts.lower !== false) chars += lowerChars;
  if (opts.numbers !== false) chars += numberChars;
  if (opts.symbols !== false) chars += symbolChars;

  if (!chars) chars = 'abcdefghijkmnpqrstuvwxyz23456789'; // fallback safe characters

  const charsLen = chars.length;
  const targetLength = Math.max(1, Math.min(length, 1000000));
  
  // Maximum chunk for Uint32Array with crypto.getRandomValues is 16384 (65,536 bytes)
  const MAX_CHUNK = 16384;
  const chunks: string[] = [];
  let remaining = targetLength;

  while (remaining > 0) {
    const currentChunkSize = Math.min(remaining, MAX_CHUNK);
    const array = new Uint32Array(currentChunkSize);
    window.crypto.getRandomValues(array);
    
    let chunkStr = '';
    for (let i = 0; i < currentChunkSize; i++) {
      chunkStr += chars[array[i] % charsLen];
    }
    chunks.push(chunkStr);
    remaining -= currentChunkSize;
  }

  return chunks.join('');
}

/**
 * Safely open external URLs in Cordova (WebView) and regular web browsers.
 * In Cordova, '_system' forces the system to launch the default external browser / app
 * (e.g. WhatsApp, Phone Dialer, Chrome for Router IP).
 */
export function openExternalUrl(url: string): void {
  if (!url) return;
  try {
    window.open(url, '_system');
  } catch {
    try {
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch {
      window.location.href = url;
    }
  }
}

/**
 * Robust parser for various debt date formats:
 * - Standard ISO strings ('2026-08-01', '2026-08-01T10:30:00Z')
 * - Localized timestamps ('2026/8/1 - 10:30 ص', '2026/10/10 - 2:15 م')
 * - Pure slash / dot / dash formats ('2026/8/1')
 */
export function parseDebtDate(dateStr?: string | null): number {
  if (!dateStr || typeof dateStr !== 'string') return 0;
  const trimmed = dateStr.trim();
  if (!trimmed) return 0;

  // Try standard Date parser first (if doesn't contain Arabic AM/PM markers)
  if (!trimmed.includes('ص') && !trimmed.includes('م')) {
    const parsed = Date.parse(trimmed);
    if (!isNaN(parsed) && parsed > 0) return parsed;
  }

  // Parse custom format like '2026/8/1 - 10:30 ص'
  const [datePart, timePart] = trimmed.split('-').map((s) => s.trim());
  if (!datePart) return 0;

  const dateTokens = datePart.split(/[\/\-.]/).map(Number);
  if (dateTokens.length < 3 || isNaN(dateTokens[0]) || isNaN(dateTokens[1]) || isNaN(dateTokens[2])) {
    return 0;
  }

  const [year, month, day] = dateTokens;
  let hours = 0;
  let minutes = 0;

  if (timePart) {
    const isPM = timePart.includes('م') || timePart.toLowerCase().includes('pm');
    const isAM = timePart.includes('ص') || timePart.toLowerCase().includes('am');
    const digitsOnly = timePart.replace(/[^\d:]/g, '');
    const timeTokens = digitsOnly.split(':').map(Number);
    if (timeTokens.length >= 2 && !isNaN(timeTokens[0]) && !isNaN(timeTokens[1])) {
      hours = timeTokens[0];
      minutes = timeTokens[1];
      if (isPM && hours < 12) hours += 12;
      if (isAM && hours === 12) hours = 0;
    }
  }

  return new Date(year, month - 1, day, hours, minutes).getTime();
}
