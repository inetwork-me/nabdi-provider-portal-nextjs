'use client'

// Display helpers for review cards: Hijri day + month only (as drawn on every Reviews frame), reviewer name
// («سلمى ش.» / anonymous «مستخدم نبضي»), the «service · practitioner» caption.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { formatHijri } from '@/lib/dates'
import { pick } from '@/lib/format'

export function useReviewFormat() {
  const locale = useLocale()
  const t = useTranslations('reviews')
  return React.useMemo(
    () => ({
      locale,
      date: (iso) => (iso ? formatHijri(String(iso).slice(0, 10), locale, { year: false }) : ''),
      name: (r) => (r?.reviewer?.anonymous || !r?.reviewer?.name ? t('anonymous') : pick(r.reviewer.name, locale)),
      /** «تنظيف أسنان · د. نوف الدوسري»; no practitioner → the unit or the service alone; unverified → «ما فيه زيارة مسجلة». */
      caption: (r) => {
        const parts = [pick(r.service, locale), r.worker ? pick(r.worker.name, locale) : pick(r.unit, locale)].filter(Boolean)
        return parts.length ? parts.join(' · ') : r.verified ? '' : t('card.noVisit')
      },
      text: (r) => {
        const body = pick(r.text, locale)
        return r.partialMask ? `${t('card.masked')} ${body}` : body
      },
    }),
    [locale, t],
  )
}
