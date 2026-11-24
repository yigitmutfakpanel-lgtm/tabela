/** Türkçe sayı, para, yüzde ve tarih biçimleri. */

const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const MONTHS_SHORT = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

function group(intStr: string): string {
  return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** 1234567.8 → "1.234.568" ; decimals ile "1.234.567,80" */
export function num(v: number, decimals = 0): string {
  if (!isFinite(v)) return '—';
  const neg = v < 0;
  const fixed = Math.abs(v).toFixed(decimals);
  const [i, f] = fixed.split('.');
  const out = group(i) + (f ? ',' + f : '');
  return (neg && Number(fixed) !== 0 ? '−' : '') + out;
}

/** 1234567 → "1.234.567 ₺" */
export function tl(v: number, decimals = 0): string {
  if (!isFinite(v)) return '—';
  return num(v, decimals) + ' ₺';
}

/** Kısa para: 1,2 mn ₺ / 845 bin ₺ */
export function tlShort(v: number): string {
  const a = Math.abs(v);
  if (a >= 1e6) return num(v / 1e6, 1) + ' mn ₺';
  if (a >= 1e4) return num(v / 1e3, 0) + ' bin ₺';
  return tl(v);
}

/** 0.0443 → "%4,43" */
export function pct(v: number, decimals = 2): string {
  if (!isFinite(v)) return '—';
  const s = num(Math.abs(v) * 100, decimals);
  return (v < 0 ? '−' : '') + '%' + s;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** 22.12.2026 */
export function date(d: Date | null | undefined): string {
  if (!d) return '—';
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}

/** Aralık 2026 */
export function monthYear(d: Date): string {
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** Ara 26 */
export function monthShort(d: Date): string {
  return `${MONTHS_SHORT[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`;
}

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Kullanıcının yazdığı sayıyı okur: "1.234.567", "1.234,56", "1234,5", "4,43", "4.43".
 * Virgül varsa ondalık ayırıcıdır, noktalar binliktir. Virgül yoksa "1.234" gibi
 * 3'lü gruplar binlik, diğer tek nokta ondalık sayılır.
 */
export function parseNum(input: string): number | undefined {
  let s = input.replace(/[\s₺%TLtl]/g, '').replace('−', '-');
  if (!s) return undefined;
  if (s.includes(',')) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, '');
  }
  const v = Number(s);
  return isFinite(v) ? v : undefined;
}

/** Giriş alanında gösterim: 1234567.5 → "1.234.567,5" */
export function numInput(v: number | undefined, maxDecimals = 2): string {
  if (v === undefined || v === null || !isFinite(v)) return '';
  const r = Math.round(v * 10 ** maxDecimals) / 10 ** maxDecimals;
  const [i, f] = String(Math.abs(r)).split('.');
  return (r < 0 ? '-' : '') + group(i) + (f ? ',' + f : '');
}

export function plural(n: number, word: string): string {
  return `${num(n)} ${word}`;
}
