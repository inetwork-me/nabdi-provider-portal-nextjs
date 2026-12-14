'use client'

// Small formatters of the Dispatch / Visits screens. Arabic times read «11:00 ص» in natural RTL order (as drawn: the
// digits keep their order, «ص» / «م» follows them to the left); an LTR isolate would flip that, so only ids use ltr().
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { formatHijri } from '@/lib/dates'
import { time12 } from '@/components/portal/home-care/shared'

export const ltr = (s) => `\u2066${s}\u2069`
export const firstName = (name, locale) => pick(name, locale).split(' ')[0]
export const km1 = (km) => (km == null ? '–' : Number(km).toFixed(1))

export function useHomeCareFormat() {
  const locale = useLocale()
  const t = useTranslations('homeCare')
  return {
    locale,
    name: (n) => pick(n, locale),
    time: (hhmm) => time12(hhmm, locale),
    service: (row) => (row.serviceKey ? t(`services.${row.serviceKey}`) : pick(row.serviceName, locale)),
    profession: (p) => (p?.profession ? t(`profession.${p.profession}`, { sex: p.sex ?? 'm' }) : ''),
    /** «اليوم · 1:30 م» / «3 رجب · 4:00 م» (Hijri day + month, no year, as drawn). */
    when: (row, today) => `${row.date === today ? t('visits.today') : formatHijri(row.date, locale, { year: false })} · ${time12(row.time, locale)}`,
    channels: (keys = []) => keys.map((k) => t(`channels.${k}`)).join(' · '),
  }
}
