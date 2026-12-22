'use client'

// Display helpers of the Services screens (Wave 3, map §2.6–2.9). Latin digits; dates Hijri only, as drawn
// («4 رجب · 10:12 ص» / "4 Rajab · 10:12 AM"); money through lib/money (AR «250.00 ر.س», EN "SAR 250.00").
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { hijriMonthName, toHijri } from '@/lib/dates'
import { formatTime, pick } from '@/lib/format'
import { formatAmount, formatMoney, formatPercent } from '@/lib/money'
import { dayOf } from '@/lib/domain/bookings'

/** «4 رجب» / "4 Rajab" (+ « 1448» with year) of an ISO date or datetime. */
export function hijriShort(iso, locale, { year = false } = {}) {
  if (!iso) return ''
  const h = toHijri(dayOf(iso))
  return `${h.day} ${hijriMonthName(h.month, locale)}${year ? ` ${h.year}` : ''}`
}

/** Branch short name for chips and joined values: «فرع العزيزية» → «العزيزية»; "Aziziyah branch" → "Aziziyah". */
export function branchShort(branch, locale) {
  const n = pick(branch?.short ?? branch?.name, locale)
  return locale === 'ar' ? n.replace(/^فرع\s+/, '') : n.replace(/\s+branch$/i, '')
}

/** Feminine sender: the user's seeded `sex` when present, else the title heuristic («مديرة النظام»). */
export const isFem = (u) => {
  const v = typeof u?.sex === 'string' ? u.sex.toLowerCase() : ''
  if (v === 'f' || v === 'female') return true
  if (v === 'm' || v === 'male') return false
  return /ة$/.test(pick(u?.title, 'ar').split(' ')[0] ?? '')
}

/** Signed change: "+4%", "+28.6%", "−6%", "+15.01%" with decimals 2 (LTR-isolated in Arabic; trailing zeros dropped). */
export function changeText(pct, locale, decimals = 1) {
  if (pct == null || Number.isNaN(pct)) return ''
  const sign = pct > 0 ? '+' : pct < 0 ? '−' : ''
  const abs = Number(Math.abs(pct).toFixed(decimals))
  return formatPercent(`${abs}`, { locale, decimals: String(abs).split('.')[1]?.length ?? 0 }).replace(/^(‎?)/, `$1${sign}`)
}

export function useServicesFormat() {
  const locale = useLocale()
  const t = useTranslations('services')
  return React.useMemo(() => {
    const money = (h, opts) => formatMoney(h ?? 0, locale, opts)
    const moneyInline = (h) => formatMoney(h ?? 0, locale, { inline: true })
    const amount = (h) => formatAmount(h ?? 0)
    const minutes = (n) => t('units.minutes', { n, m: String(n) })
    const time = (iso) => formatTime(iso, locale)
    const day = (iso, opts) => hijriShort(iso, locale, opts)
    /** «4 رجب · 10:12 ص». */
    const when = (iso) => `${day(iso)} · ${time(iso)}`
    const name = (x) => pick(x, locale)
    /** Joined branch names «العزيزية · النسيم». */
    const branches = (list) => list.map((b) => branchShort(b, locale)).filter(Boolean).join(' · ')
    /** Log «التغيير» text (map §2.8): AR «السعر من 240.00 إلى 250.00 ر.س», EN "Price SAR 240.00 → SAR 250.00". */
    const logChange = (r) => {
      const isPriceKind = ['price', 'new', 'approved', 'declined', 'withdrawn'].includes(r.kind)
      if (isPriceKind) {
        if (r.from == null) return t('log.change.new', { to: moneyInline(r.to) })
        return t('log.change.price', { from: locale === 'ar' ? amount(r.from) : money(r.from), to: moneyInline(r.to) })
      }
      // v1.2: «أضفنا العدة المطلوبة: شنطة التمريض» (kit names from the server, `kitNames`).
      if (r.kind === 'kits') return t('log.change.kits', { kits: (r.kitNames ?? []).map((k) => pick(k, locale)).join(locale === 'ar' ? '، ' : ', ') })
      if (r.kind === 'duration') return t('log.change.duration', { from: String(r.from), to: minutes(Number(r.to)) })
      if (t.has(`log.change.${r.kind}`)) return t(`log.change.${r.kind}`)
      return r.kind
    }
    return { locale, money, amount, minutes, time, day, when, name, branches, logChange, change: (p, decimals) => changeText(p, locale, decimals) }
  }, [locale, t])
}
