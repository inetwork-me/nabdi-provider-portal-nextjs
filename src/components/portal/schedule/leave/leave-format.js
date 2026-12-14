'use client'

// Display helpers for Leave & holidays and the Doctor schedule (WAVE3_MAP §2.4–2.5). Hijri first, Gregorian second
// with Latin months; Latin digits; counts through ICU plurals with the number passed pre-formatted as `m`.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { formatGregorian, hijriMonthName, toHijri } from '@/lib/dates'
import { formatTime, pick } from '@/lib/format'

/**
 * Hijri period: «25 رجب» · «من 11 إلى 13 رجب» · «من 29 رجب إلى 2 شعبان» (+ « 1448» with year).
 * EN: "25 Rajab" · "11 to 13 Rajab" · "29 Rajab to 2 Sha'ban". rangeT = t('leave.period.range', { from, to }).
 */
export function hijriPeriod(from, to, locale, rangeT, { year = false } = {}) {
  const a = toHijri(from)
  const b = toHijri(to ?? from)
  const y = year ? ` ${b.year}` : ''
  const m = (h) => hijriMonthName(h.month, locale)
  if (!to || to === from) return `${a.day} ${m(a)}${y}`
  if (a.year === b.year && a.month === b.month) return `${rangeT(String(a.day), String(b.day))} ${m(b)}${y}`
  const left = `${a.day} ${m(a)}${year && a.year !== b.year ? ` ${a.year}` : ''}`
  return `${rangeT(left, `${b.day} ${m(b)}`)}${y}`
}

/** Gregorian line (Latin in both languages): "3 Jan 2027" · "20–22 Dec 2026" · "29 Dec 2026 – 2 Jan 2027". */
export function gregorianPeriod(from, to) {
  const g = (iso, opts) => formatGregorian(iso, 'en', { month: 'short', ...opts })
  if (!to || to === from) return g(from)
  const [fy, fm] = from.split('-')
  const [ty, tm] = to.split('-')
  if (fy === ty && fm === tm) return `${Number(from.slice(8))}–${g(to)}`
  if (fy === ty) return `${g(from, { year: false })} – ${g(to)}`
  return `${g(from)} – ${g(to)}`
}

/** 'HH:MM' → «8:00 ص» / "8:00 AM". */
export const clock = (hhmm, locale) => formatTime(`2026-01-01T${hhmm}:00+03:00`, locale)

// Users carry no gender (seed); the copy that addresses a person follows the first name. «ممارسة» / «مديرة» titles
// end in ة too. Inference flagged in the Wave 3 report.
const FEMALE = new Set(['نوف', 'ريم', 'هيفاء', 'منى', 'سارة', 'نورة', 'هند', 'أمل', 'مها', 'عبير', 'ريما', 'لمى'])
/** The seeded `sex` when the record carries it ('f' | 'm', also 'female' / 'male'), else null. */
export function seededSex(p) {
  const v = typeof p?.sex === 'string' ? p.sex.toLowerCase() : ''
  if (v === 'f' || v === 'female') return 'f'
  if (v === 'm' || v === 'male') return 'm'
  return null
}

/** 'f' | 'm' for ICU selects: the user's real `sex` (seed), else the first-name heuristic below. */
export function staffSex(p) {
  const seeded = seededSex(p)
  if (seeded) return seeded
  const ar = pick(p?.name, 'ar').replace(/^د\.\s*/, '')
  const first = ar.split(' ')[0] ?? ''
  if (FEMALE.has(first) || /ة$/.test(first)) return 'f'
  return 'm'
}

/** «د. ريم الشهري» → «د. ريم»; "Dr. Reem Al-Shehri" → "Dr. Reem". Non-doctors keep the full name. */
export function shortName(p, locale) {
  const full = pick(p?.name, locale)
  const parts = full.split(' ')
  return /^(د\.|Dr\.)$/.test(parts[0]) && parts.length > 2 ? parts.slice(0, 2).join(' ') : full
}

/** Hook: the helpers that need translations. */
export function useLeaveFormat() {
  const locale = useLocale()
  const t = useTranslations('schedule.leave')
  return React.useMemo(() => {
    const rangeT = (from, to) => t('period.range', { from, to })
    const count = (key, n) => t(`count.${key}`, { n, m: String(n) })
    /** Department line under a name: a doctor's clinic specialty (D1), else the role. */
    const dept = (p) => (p?.role === 'doctor' && p.specialty ? pick(p.specialty, locale) : p?.role ? t(`dept.${p.role}`) : '')
    return {
      locale,
      count,
      dept,
      name: (p) => pick(p?.name, locale),
      initials: (p) => pick(p?.initials, locale),
      period: (from, to, opts) => hijriPeriod(from, to, locale, rangeT, opts),
      gregorian: gregorianPeriod,
      clock: (hhmm) => clock(hhmm, locale),
      hijriShort: (iso) => {
        const h = toHijri(iso)
        return `${h.day} ${hijriMonthName(h.month, locale)}`
      },
    }
  }, [locale, t])
}
