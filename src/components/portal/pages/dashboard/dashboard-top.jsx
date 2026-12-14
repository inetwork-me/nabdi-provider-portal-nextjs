'use client'

// Dashboard page top (WAVE1_MAP §2.1, A 56:5028 / EN 61:6721): single crumb «الرئيسية» / Home and the greeting row —
// the only page with one. «صباح الخير يا سارة» + date line «الأحد 4 رجب 1448 · 13 Dec 2026 · فرع العزيزية»
// (Hijri first, Gregorian in English LTR, current branch; «كل الفروع» when all branches are on).
// Actions: primary «سجّل حضور مريض» (tick-circle), outline «حجز جديد» (add → /bookings/new). 768: round tick-circle.
import { useLocale, useTranslations } from 'next-intl'
import { formatGregorian, formatHijri, weekdayName } from '@/lib/dates'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { GreetingRow } from '@/components/portal/page-top'
import { useResolveAction } from '../route-top'

const ACTIONS = {
  secondary: { label: 'actions.newBooking', icon: 'add', href: '/bookings/new', flow: 'new-booking' },
  primary: { label: 'actions.checkIn', icon: 'tick-circle', flow: 'check-in' },
}

/** Crumb only (loading / error before the session arrives). */
export function DashboardCrumbs() {
  const t = useTranslations('common')
  return <PageCrumbs items={[{ label: t('home') }]} />
}

export function DashboardTop({ userName, branchName, allBranches, today }) {
  const locale = useLocale()
  const t = useTranslations('dashboard')
  const tShell = useTranslations('shell')
  const resolve = useResolveAction('dashboard')
  const first = (userName?.[locale] ?? '').replace(/^د\.\s*|^Dr\.\s*/, '').split(' ')[0]
  const branch = allBranches ? tShell('branch.all') : branchName?.[locale]
  const caption = (
    <>
      {weekdayName(today, locale, 'long')} {formatHijri(today, locale)} · <bdi dir="ltr">{formatGregorian(today, 'en')}</bdi>
      {branch ? ` · ${branch}` : null}
    </>
  )
  return (
    <>
      <DashboardCrumbs />
      <GreetingRow
        title={t('greeting', { name: first })}
        caption={caption}
        actions={{ secondary: resolve(ACTIONS.secondary), primary: resolve(ACTIONS.primary) }}
      />
    </>
  )
}
