import { formatHijri, formatGregorian, formatHijriNumeric, parseISO } from './dates'

/** Pure display helpers shared by every module (client- and server-safe). Latin digits everywhere. */

/** Bilingual record text {ar,en} → string for the locale (falls back to the other language). */
export const pick = (text, locale) => (text == null ? '' : typeof text === 'string' ? text : (text[locale] ?? text.ar ?? text.en ?? ''))

/** 2,400 · 1,284,560 — grouped, Latin digits, up to `decimals`. */
export function formatNumber(n, { decimals = 0, min = 0 } = {}) {
  if (n == null || Number.isNaN(n)) return '—'
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: decimals, minimumFractionDigits: min }).format(n)
}

/** Whole days from `fromIso` to `toIso` (date parts only; negative when toIso is earlier). */
export function daysBetween(fromIso, toIso) {
  return Math.round((parseISO(toIso.slice(0, 10)) - parseISO(fromIso.slice(0, 10))) / 86400000)
}

/**
 * The two-calendar date of every table and detail: Hijri first (Umm al-Qura, the default), Gregorian below.
 * style 'long' → "16 رجب 1448" + "25 ديسمبر 2026"; 'numeric' → "16/07/1448" + "25 Dec 2026".
 */
export function dateTwin(iso, locale = 'ar', { style = 'long', year = true } = {}) {
  if (!iso) return { hijri: '—', gregorian: '' }
  const d = iso.slice(0, 10)
  return {
    hijri: style === 'numeric' ? formatHijriNumeric(d) : formatHijri(d, locale, { year }),
    gregorian: formatGregorian(d, locale, { year, month: 'short' }),
  }
}

/** "10:40 AM" / "10:40 ص" from an ISO datetime with offset (shown in Riyadh time). */
export function formatTime(isoDateTime, locale = 'ar') {
  if (!isoDateTime) return ''
  return new Intl.DateTimeFormat(`${locale}-u-nu-latn`, { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Riyadh' }).format(new Date(isoDateTime))
}
