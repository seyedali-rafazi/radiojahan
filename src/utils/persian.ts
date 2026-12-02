const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

export function formatPersianNumber(value: number): string {
  const formatted = Math.max(0, Math.floor(value)).toLocaleString('en-US').replace(/,/g, '٬');
  return toPersianDigits(formatted);
}

const JALALI_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

/**
 * Accurate Gregorian-to-Jalali (Solar Hijri) conversion algorithm.
 */
export function gregorianToJalali(gy: number, gm: number, gd: number): { jy: number; jm: number; jd: number } {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    355666 +
    365 * gy +
    Math.floor((gy2 + 3) / 4) -
    Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) +
    gd +
    g_d_m[gm - 1];
  let jy = -1595 + 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let jm: number;
  let jd: number;
  if (days < 186) {
    jm = 1 + Math.floor(days / 31);
    jd = 1 + (days % 31);
  } else {
    jm = 7 + Math.floor((days - 186) / 30);
    jd = 1 + ((days - 186) % 30);
  }
  return { jy, jm, jd };
}

export function formatJalaliDate(timestampMs: number): string {
  const date = new Date(timestampMs);
  const { jy, jm, jd } = gregorianToJalali(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate()
  );
  const monthName = JALALI_MONTHS[jm - 1] ?? '';
  return `${toPersianDigits(jd)} ${monthName} ${toPersianDigits(jy)}`;
}

export function formatJalaliDateTime(timestampMs: number): string {
  const date = new Date(timestampMs);
  const now = new Date();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const timeStr = toPersianDigits(`${hours}:${minutes}`);

  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterdayStart = todayStart - 86400000;

  if (timestampMs >= todayStart) {
    return `امروز • ${timeStr}`;
  }
  if (timestampMs >= yesterdayStart) {
    return `دیروز • ${timeStr}`;
  }

  const { jm, jd } = gregorianToJalali(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate()
  );
  const monthName = JALALI_MONTHS[jm - 1] ?? '';
  return `${toPersianDigits(jd)} ${monthName} • ${timeStr}`;
}

export function formatBitrate(bitrate?: number | null): string | null {
  if (!bitrate || bitrate <= 0) return null;
  return `${toPersianDigits(bitrate)} kbps`;
}

export function formatStationGenre(tags?: string | null): string {
  if (!tags || !tags.trim()) return 'رادیو زنده';
  const cleaned = tags
    .split(',')
    .map((t) => t.trim())
    .filter((t) => t.length > 0 && t.length < 24)
    .slice(0, 2);
  if (cleaned.length === 0) return 'رادیو زنده';
  return cleaned
    .map((tag) => tag.charAt(0).toUpperCase() + tag.slice(1))
    .join(' • ');
}

export function formatStationLanguage(language?: string | null): string {
  if (!language || !language.trim()) return '';
  const first = language.split(',')[0]?.trim() ?? '';
  if (!first) return '';
  const map: Record<string, string> = {
    persian: 'فارسی',
    farsi: 'فارسی',
    english: 'انگلیسی',
    german: 'آلمانی',
    french: 'فرانسوی',
    spanish: 'اسپانیایی',
    italian: 'ایتالیایی',
    japanese: 'ژاپنی',
    arabic: 'عربی',
    turkish: 'ترکی',
    russian: 'روسی',
    chinese: 'چینی',
    korean: 'کره‌ای',
    portuguese: 'پرتغالی',
    dutch: 'هلندی',
    polish: 'لهستانی',
    swedish: 'سوئدی',
    greek: 'یونانی',
    hindi: 'هندی',
  };
  return map[first.toLowerCase()] ?? first.charAt(0).toUpperCase() + first.slice(1);
}
