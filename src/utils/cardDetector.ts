/**
 * Offline Credit/Debit Card Brand Detection & Luhn Validation Utility
 */

export interface CardBrandInfo {
  id: string;
  name: string;
  arabicName: string;
  bgGradient: string;
  textColor: string;
  accentColor: string;
  chipStyle: 'gold' | 'silver' | 'obsidian' | 'platinum';
  formatPattern: number[]; // e.g. [4, 4, 4, 4] or [4, 6, 5]
  cvvLength: number;
  badgeBg: string;
  logoType: 'visa' | 'mastercard' | 'amex' | 'discover' | 'unionpay' | 'jcb' | 'diners' | 'mada' | 'qicard' | 'zaincash' | 'meeza' | 'maestro' | 'generic';
}

/**
 * Validates a credit card number using the offline Luhn algorithm.
 */
export function validateLuhn(cardNumber: string): boolean {
  const clean = cardNumber.replace(/\D/g, '');
  if (!clean || clean.length < 13) return false;

  let sum = 0;
  let shouldDouble = false;

  for (let i = clean.length - 1; i >= 0; i--) {
    let digit = parseInt(clean.charAt(i), 10);

    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }

    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

// Mada BIN prefixes (Saudi Arabia local network)
const MADA_BINS = [
  '400840', '409201', '410621', '417633', '422817', '422818', '422819', '428331',
  '428671', '428672', '428673', '431361', '432328', '434107', '439014', '440533',
  '440647', '440795', '446404', '457865', '457997', '462220', '468540', '468541',
  '468542', '468543', '474491', '483010', '483011', '483012', '484783', '486094',
  '489318', '489319', '490348', '490370', '490390', '490456', '490510', '490511',
  '493428', '504300', '506968', '508160', '513213', '521076', '524130', '524514',
  '529415', '529741', '530060', '530906', '531095', '532013', '535825', '535989',
  '536023', '537767', '539931', '543085', '543357', '549760', '554180', '557606',
  '558848', '588845', '588848', '588850', '589005', '589206', '604906', '605141',
  '636120', '968201', '968202', '968203', '968204', '968205', '968206', '968207'
];

/**
 * Detects card brand completely offline using BIN ranges & prefix rules.
 */
export function detectCardBrand(cardNumber: string): CardBrandInfo {
  const clean = cardNumber.replace(/\D/g, '');

  // 1. Mada (مدى - السعودية) - Specific BIN check first
  if (clean.length >= 4) {
    const bin6 = clean.slice(0, 6);
    const bin4 = clean.slice(0, 4);
    if (MADA_BINS.some(b => b.startsWith(bin4) || b.startsWith(bin6))) {
      return {
        id: 'mada',
        name: 'Mada',
        arabicName: 'مدى (Mada)',
        bgGradient: 'from-emerald-950 via-teal-900 to-slate-950',
        textColor: 'text-emerald-100',
        accentColor: 'border-emerald-400/40 text-emerald-300',
        chipStyle: 'gold',
        formatPattern: [4, 4, 4, 4],
        cvvLength: 3,
        badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
        logoType: 'mada'
      };
    }
  }

  // 2. Qi Card / MasterQi / KIC (كي كارت - العراق)
  if (clean.startsWith('5000') || clean.startsWith('506') || clean.startsWith('6280') || clean.startsWith('5202') || clean.startsWith('53209')) {
    return {
      id: 'qicard',
      name: 'Qi Card',
      arabicName: 'كي كارت (Qi Card)',
      bgGradient: 'from-amber-950 via-yellow-900 to-amber-950',
      textColor: 'text-amber-100',
      accentColor: 'border-amber-400/40 text-amber-300',
      chipStyle: 'gold',
      formatPattern: [4, 4, 4, 4],
      cvvLength: 3,
      badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      logoType: 'qicard'
    };
  }

  // 3. ZainCash (زين كاش)
  if (clean.startsWith('964') || clean.startsWith('888') || clean.startsWith('7700') || clean.startsWith('7800')) {
    return {
      id: 'zaincash',
      name: 'ZainCash',
      arabicName: 'زين كاش (ZainCash)',
      bgGradient: 'from-rose-950 via-pink-900 to-purple-950',
      textColor: 'text-rose-100',
      accentColor: 'border-rose-400/40 text-rose-300',
      chipStyle: 'platinum',
      formatPattern: [4, 4, 4, 4],
      cvvLength: 3,
      badgeBg: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
      logoType: 'zaincash'
    };
  }

  // 4. Meeza (ميزة - مصر)
  if (clean.startsWith('5078') || clean.startsWith('5045')) {
    return {
      id: 'meeza',
      name: 'Meeza',
      arabicName: 'ميزة (Meeza)',
      bgGradient: 'from-green-950 via-emerald-900 to-teal-950',
      textColor: 'text-emerald-100',
      accentColor: 'border-emerald-400/40 text-emerald-300',
      chipStyle: 'gold',
      formatPattern: [4, 4, 4, 4],
      cvvLength: 3,
      badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      logoType: 'meeza'
    };
  }

  // 5. American Express (Amex)
  if (clean.startsWith('34') || clean.startsWith('37')) {
    return {
      id: 'amex',
      name: 'American Express',
      arabicName: 'أمريكان إكسبريس (Amex)',
      bgGradient: 'from-slate-800 via-cyan-950 to-slate-900',
      textColor: 'text-cyan-100',
      accentColor: 'border-cyan-400/40 text-cyan-300',
      chipStyle: 'silver',
      formatPattern: [4, 6, 5],
      cvvLength: 4,
      badgeBg: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
      logoType: 'amex'
    };
  }

  // 6. Visa
  if (clean.startsWith('4')) {
    return {
      id: 'visa',
      name: 'Visa',
      arabicName: 'فيزا (Visa)',
      bgGradient: 'from-blue-950 via-indigo-900 to-slate-950',
      textColor: 'text-blue-100',
      accentColor: 'border-blue-400/40 text-blue-300',
      chipStyle: 'gold',
      formatPattern: [4, 4, 4, 4],
      cvvLength: 3,
      badgeBg: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
      logoType: 'visa'
    };
  }

  // 7. Mastercard
  const num2 = parseInt(clean.slice(0, 2), 10);
  const num4 = parseInt(clean.slice(0, 4), 10);
  if ((num2 >= 51 && num2 <= 55) || (num4 >= 2221 && num4 <= 2720)) {
    return {
      id: 'mastercard',
      name: 'Mastercard',
      arabicName: 'ماستركارد (Mastercard)',
      bgGradient: 'from-zinc-950 via-stone-900 to-orange-950',
      textColor: 'text-amber-100',
      accentColor: 'border-orange-400/40 text-orange-300',
      chipStyle: 'gold',
      formatPattern: [4, 4, 4, 4],
      cvvLength: 3,
      badgeBg: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
      logoType: 'mastercard'
    };
  }

  // 8. Discover
  if (
    clean.startsWith('6011') ||
    clean.startsWith('65') ||
    (num2 >= 64 && num2 <= 69) ||
    (num4 >= 6221 && num4 <= 6229)
  ) {
    return {
      id: 'discover',
      name: 'Discover',
      arabicName: 'ديسكفر (Discover)',
      bgGradient: 'from-orange-950 via-amber-900 to-slate-950',
      textColor: 'text-orange-100',
      accentColor: 'border-orange-400/40 text-orange-300',
      chipStyle: 'silver',
      formatPattern: [4, 4, 4, 4],
      cvvLength: 3,
      badgeBg: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
      logoType: 'discover'
    };
  }

  // 9. UnionPay
  if (clean.startsWith('62') || clean.startsWith('81')) {
    return {
      id: 'unionpay',
      name: 'UnionPay',
      arabicName: 'يونيون باي (UnionPay)',
      bgGradient: 'from-red-950 via-slate-900 to-cyan-950',
      textColor: 'text-red-100',
      accentColor: 'border-red-400/40 text-red-300',
      chipStyle: 'gold',
      formatPattern: [4, 4, 4, 4],
      cvvLength: 3,
      badgeBg: 'bg-red-500/20 text-red-300 border-red-500/40',
      logoType: 'unionpay'
    };
  }

  // 10. JCB
  if (num4 >= 3528 && num4 <= 3589) {
    return {
      id: 'jcb',
      name: 'JCB',
      arabicName: 'جي سي بي (JCB)',
      bgGradient: 'from-blue-950 via-emerald-950 to-indigo-950',
      textColor: 'text-blue-100',
      accentColor: 'border-emerald-400/40 text-emerald-300',
      chipStyle: 'gold',
      formatPattern: [4, 4, 4, 4],
      cvvLength: 3,
      badgeBg: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
      logoType: 'jcb'
    };
  }

  // 11. Diners Club
  if ((num2 >= 30 && num2 <= 30) || clean.startsWith('36') || clean.startsWith('38')) {
    return {
      id: 'diners',
      name: 'Diners Club',
      arabicName: 'داينرز كلوب (Diners Club)',
      bgGradient: 'from-slate-900 via-sky-950 to-slate-950',
      textColor: 'text-sky-100',
      accentColor: 'border-sky-400/40 text-sky-300',
      chipStyle: 'silver',
      formatPattern: [4, 6, 4],
      cvvLength: 3,
      badgeBg: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
      logoType: 'diners'
    };
  }

  // 12. Maestro
  if (clean.startsWith('50') || (num2 >= 56 && num2 <= 58) || clean.startsWith('67')) {
    return {
      id: 'maestro',
      name: 'Maestro',
      arabicName: 'مايسترو (Maestro)',
      bgGradient: 'from-sky-950 via-blue-950 to-indigo-950',
      textColor: 'text-sky-100',
      accentColor: 'border-sky-400/40 text-sky-300',
      chipStyle: 'silver',
      formatPattern: [4, 4, 4, 4],
      cvvLength: 3,
      badgeBg: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
      logoType: 'maestro'
    };
  }

  // Default Generic Card
  return {
    id: 'generic',
    name: 'Card',
    arabicName: 'بطاقة مصرفية',
    bgGradient: 'from-slate-900 via-indigo-950 to-slate-950',
    textColor: 'text-slate-100',
    accentColor: 'border-indigo-400/30 text-indigo-300',
    chipStyle: 'gold',
    formatPattern: [4, 4, 4, 4],
    cvvLength: 3,
    badgeBg: 'bg-slate-700/30 text-slate-300 border-slate-600/40',
    logoType: 'generic'
  };
}

/**
 * Formats a card number according to its brand spacing.
 */
export function formatCardNumberByBrand(number: string, brand: CardBrandInfo): string {
  const clean = number.replace(/\D/g, '');
  if (!clean) return '';

  let result = '';
  let index = 0;

  for (const groupLength of brand.formatPattern) {
    if (index >= clean.length) break;
    const chunk = clean.slice(index, index + groupLength);
    result += (result ? ' ' : '') + chunk;
    index += groupLength;
  }

  if (index < clean.length) {
    result += ' ' + clean.slice(index);
  }

  return result;
}
