/**
 * Tafqeet Utility: Converts numeric amounts to Arabic words.
 */
export function tafqeet(num: number | string): string {
  const n = typeof num === 'string' ? parseFloat(num) : num;
  if (!n || isNaN(n) || n <= 0) return '';

  const ones = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];
  const tens = ['', 'عشرة', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
  const hundreds = ['', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];

  const getGroupWords = (val: number): string => {
    const words: string[] = [];
    const h = Math.floor(val / 100);
    const rem = val % 100;
    const t = Math.floor(rem / 10);
    const o = rem % 10;

    if (h > 0) words.push(hundreds[h]);

    if (rem === 11) {
      words.push('أحد عشر');
    } else if (rem === 12) {
      words.push('اثنا عشر');
    } else {
      if (o > 0 && t !== 1) words.push(ones[o]);
      if (t === 1 && o > 2) words.push(ones[o] + ' عشر');
      else if (t > 1) words.push(tens[t]);
    }
    return words.join(' و').replace('و و', 'و');
  };

  const integerPart = Math.floor(n);
  if (integerPart === 0) return 'صفر';

  const parts: string[] = [];
  const millions = Math.floor(integerPart / 1000000);
  const thousands = Math.floor((integerPart % 1000000) / 1000);
  const remainder = integerPart % 1000;

  if (millions > 0) {
    if (millions === 1) parts.push('مليون');
    else if (millions === 2) parts.push('مليونان');
    else if (millions >= 3 && millions <= 10) parts.push(getGroupWords(millions) + ' ملايين');
    else parts.push(getGroupWords(millions) + ' مليون');
  }

  if (thousands > 0) {
    if (thousands === 1) parts.push('ألف');
    else if (thousands === 2) parts.push('ألفان');
    else if (thousands >= 3 && thousands <= 10) parts.push(getGroupWords(thousands) + ' آلاف');
    else parts.push(getGroupWords(thousands) + ' ألف');
  }

  if (remainder > 0) {
    parts.push(getGroupWords(remainder));
  }

  return parts.join(' و') + ' فقط لا غير';
}
