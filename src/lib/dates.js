/**
 * Dates: stored as ISO (Gregorian) "YYYY-MM-DD" strings. Displayed Hijri (Umm al-Qura) first,
 * Gregorian second. Latin digits in both languages. Pure functions (safe on server and client).
 */
const DAY = 86400000
const CAL = 'islamic-umalqura'

/** Demo "today" (Provider Portal Figma): Sunday 4 Rajab 1448 = 13 Dec 2026. One setting so screenshots match. */
export const DEMO_TODAY = '2026-12-13'
/** Supply's fixture day, kept for the copied DS showcase (28 Jumada II 1448 = 8 Dec 2026). */
export const FIXTURE_TODAY = '2026-12-08'

/** ISO "YYYY-MM-DD" → Date at 12:00 UTC (no time-zone drift). */
export function parseISO(iso) {
  if (iso instanceof Date) return new Date(Date.UTC(iso.getUTCFullYear(), iso.getUTCMonth(), iso.getUTCDate(), 12))
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d, 12))
}
export function toISO(date) {
  const d = parseISO(date)
  return d.toISOString().slice(0, 10)
}
export function addDays(iso, n) {
  return toISO(new Date(parseISO(iso).getTime() + n * DAY))
}

const fmtCache = new Map()
function fmt(locale, opts) {
  const key = locale + JSON.stringify(opts)
  if (!fmtCache.has(key)) fmtCache.set(key, new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...opts }))
  return fmtCache.get(key)
}

/** Gregorian ISO → { year, month (1-12), day } in Umm al-Qura. */
export function toHijri(iso) {
  const parts = fmt(`en-u-ca-${CAL}-nu-latn`, { year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(parseISO(iso))
  const get = (t) => Number(parts.find((p) => p.type === t).value)
  return { year: get('year'), month: get('month'), day: get('day') }
}

/** Umm al-Qura { year, month, day } → Gregorian ISO. */
export function fromHijri(year, month, day) {
  // Estimate from the epoch (1 Muharram 1 AH ≈ 622-07-19), then walk to the exact day.
  const est = Date.UTC(622, 6, 19, 12) + Math.round(((year - 1) * 354.36707 + (month - 1) * 29.530588 + (day - 1)) * DAY)
  let t = est
  for (let i = 0; i < 60; i++) {
    const h = toHijri(new Date(t))
    const diff = (year - h.year) * 355 + (month - h.month) * 30 + (day - h.day)
    if (diff === 0) return toISO(new Date(t))
    t += Math.sign(diff) * Math.max(1, Math.abs(diff) > 2 ? Math.floor(Math.abs(diff) * 0.9) : 1) * DAY
  }
  throw new Error(`fromHijri: no date for ${year}-${month}-${day}`)
}

/** Number of days in a Hijri month (29 or 30). */
export function hijriMonthLength(year, month) {
  const first = fromHijri(year, month, 1)
  return toHijri(addDays(first, 29)).month === month ? 30 : 29
}

export function hijriMonthName(month, locale = 'ar', style = 'long') {
  const iso = fromHijri(1448, month, 15)
  const name = fmt(`${locale}-u-ca-${CAL}-nu-latn`, { month: style }).format(parseISO(iso))
  // Figma spells the last two months 'Dhu al-Qadah' / 'Dhu al-Hijjah' (ICU: 'Dhuʻl-…').
  return locale === 'en' ? name.replace(/^Dhuʻl-Qiʻdah$/, 'Dhu al-Qadah').replace(/^Dhuʻl-Hijjah$/, 'Dhu al-Hijjah') : name
}
export function gregorianMonthName(month, locale = 'ar', style = 'long') {
  return fmt(`${locale}-u-nu-latn`, { month: style }).format(new Date(Date.UTC(2026, month - 1, 15, 12)))
}
export function weekdayName(iso, locale = 'ar', style = 'short') {
  return fmt(`${locale}-u-nu-latn`, { weekday: style }).format(parseISO(iso))
}

/** "28 جمادى الآخرة 1448" / "28 Jumada II 1448". opts: { year: true, weekday: false, month: 'long'|'short' } */
export function formatHijri(iso, locale = 'ar', { year = true, weekday = false, month = 'long' } = {}) {
  const h = toHijri(iso)
  const out = [`${h.day} ${hijriMonthName(h.month, locale, month)}${year ? ` ${h.year}` : ''}`]
  if (weekday) out.unshift(weekdayName(iso, locale))
  return out.join(' ')
}
/** "8 ديسمبر 2026" / "8 Dec 2026". */
export function formatGregorian(iso, locale = 'ar', { year = true, month = locale === 'ar' ? 'long' : 'short' } = {}) {
  const d = parseISO(iso)
  return `${d.getUTCDate()} ${gregorianMonthName(d.getUTCMonth() + 1, locale, month)}${year ? ` ${d.getUTCFullYear()}` : ''}`
}
/** Numeric Hijri "28/06/1448" (dd/mm/yyyy, Latin digits) — the Date Field display. */
export function formatHijriNumeric(iso) {
  const h = toHijri(iso)
  return `${String(h.day).padStart(2, '0')}/${String(h.month).padStart(2, '0')}/${h.year}`
}
export function formatGregorianNumeric(iso) {
  const d = parseISO(iso)
  return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`
}
/** Readout line: "Wed 29 Jumada II 1448 AH · 9 Dec 2026" / Arabic equivalent with هـ. */
export function formatReadout(iso, locale = 'ar') {
  const suffix = locale === 'ar' ? 'هـ' : 'AH'
  return `${formatHijri(iso, locale, { weekday: true })}${locale === 'ar' ? '' : ' '}${suffix} · ${formatGregorian(iso, locale)}`
}

/**
 * Weeks for a month grid, week starting Sunday. calendar: 'hijri' | 'gregorian'.
 * Returns { weeks: [[{ iso, day, altDay, outside }]], title: {year, month} }.
 */
export function monthGrid(calendar, year, month) {
  let firstISO, len
  if (calendar === 'hijri') { firstISO = fromHijri(year, month, 1); len = hijriMonthLength(year, month) }
  else {
    firstISO = toISO(new Date(Date.UTC(year, month - 1, 1, 12)))
    len = new Date(Date.UTC(year, month, 0)).getUTCDate()
  }
  const start = addDays(firstISO, -parseISO(firstISO).getUTCDay())
  const cells = []
  const total = Math.ceil((parseISO(firstISO).getUTCDay() + len) / 7) * 7
  for (let i = 0; i < total; i++) {
    const iso = addDays(start, i)
    const h = toHijri(iso)
    const g = parseISO(iso)
    const main = calendar === 'hijri' ? h : { year: g.getUTCFullYear(), month: g.getUTCMonth() + 1, day: g.getUTCDate() }
    const alt = calendar === 'hijri' ? g.getUTCDate() : h.day
    cells.push({ iso, day: main.day, altDay: alt, outside: main.month !== month })
  }
  const weeks = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return { weeks, year, month }
}
