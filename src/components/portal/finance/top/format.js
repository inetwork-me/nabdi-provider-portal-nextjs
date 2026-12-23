// Finance formatting + download helpers (builder A, Wave 5). Client and server safe (no hooks).
//   hijriRange       «26 جمادى الآخرة إلى 3 رجب» / "4 to 10 Rajab" (the day only on the left when the month is shared)
//   gregRange        "13–19 Dec 2026" · "29 Nov–5 Dec 2026" (Latin, English month as drawn in both languages)
//   whenLine         «السبت 3 رجب · 11:59 م» / "Sat 3 Rajab · 11:59 PM" (Riyadh)
//   pct              0.1 → «‎10%‎» / "10%"
//   statementHref / settlementPdfHref → the GET routes (D16: PDF = print view in a new tab, Excel = CSV with a BOM)
import { formatHijri, toHijri, weekdayName } from '@/lib/dates'
import { formatPercent } from '@/lib/money'
import { formatTime } from '@/lib/format'
import { riyadhDate } from '@/lib/domain/settlement'
import { withBase } from '@/lib/demo'

export const dayMonth = (iso, locale) => formatHijri(riyadhDate(iso), locale, { year: false })
/** «الأحد 11 رجب» / "Sun 11 Rajab" (v1.1 #15 bank note). */
export const weekdayDayMonth = (iso, locale) => `${weekdayName(riyadhDate(iso), locale, locale === 'ar' ? 'long' : 'short')} ${dayMonth(iso, locale)}`

/** t = useTranslations('finance') (needs `range`). */
export function hijriRange(from, to, locale, t) {
  const a = toHijri(from)
  const b = toHijri(to)
  const left = a.month === b.month && a.year === b.year ? String(a.day) : dayMonth(from, locale)
  return t('range', { from: left, to: dayMonth(to, locale) })
}

const MON = (iso) => new Intl.DateTimeFormat('en-u-nu-latn', { month: 'short', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`))
export function gregRange(from, to) {
  const [y1, m1, d1] = from.split('-').map(Number)
  const [y2, m2, d2] = to.split('-').map(Number)
  if (y1 === y2 && m1 === m2) return `${d1}–${d2} ${MON(to)} ${y2}`
  if (y1 === y2) return `${d1} ${MON(from)}–${d2} ${MON(to)} ${y2}`
  return `${d1} ${MON(from)} ${y1}–${d2} ${MON(to)} ${y2}`
}
export const gregDay = (iso) => {
  const d = riyadhDate(iso)
  return `${Number(d.slice(8, 10))} ${MON(d)} ${d.slice(0, 4)}`
}

export function whenLine(iso, locale) {
  const d = riyadhDate(iso)
  return `${weekdayName(d, locale, locale === 'ar' ? 'long' : 'short')} ${dayMonth(d, locale)} · ${formatTime(iso, locale)}`
}

export const pct = (rate, locale) => formatPercent(Math.round(rate * 1000) / 10, { decimals: 1, locale })

// PDF = the print view page itself (it checks the role and the range, and 404s a bad one), not the GET route's 302:
// on GitHub Pages there is no server, so a new tab on /api/… is a missing page («ما لقينا هالصفحة»). Excel stays the
// GET route, fetched (the Pages build runs route handlers inside fetch()).
export function statementHref({ type, from, to, branch = 'all', format, locale }) {
  if (format !== 'excel') return `/${locale}/print/finance/statement?${new URLSearchParams({ type, from, to, branch })}`
  const sp = new URLSearchParams({ locale, type, from, to, branch, format: 'csv' })
  return `/api/actions/finance/statement?${sp}`
}
export const settlementPdfHref = (week, locale) => `/${locale}/print/finance/settlement/${week}`

/** Opens a print view (PDF, D16) in a new tab. */
export function openPrint(href) {
  if (typeof window !== 'undefined') window.open(withBase(href), '_blank', 'noopener')
}

/** Fetches a file (CSV) and saves it; throws { code } with the server's error key on a refusal. */
export async function saveFile(href) {
  let res
  try {
    res = await fetch(href, { headers: { accept: 'text/csv,application/json' } })
  } catch {
    throw Object.assign(new Error('network'), { code: 'network' })
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw Object.assign(new Error(body.error ?? 'server'), { code: body.error ?? 'server' })
  }
  const blob = await res.blob()
  const name = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? 'nabdi-statement.csv'
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = decodeURIComponent(name)
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
