'use client'

// Dashboard page top (WAVE1_MAP §2.1, A 56:5028 / EN 61:6721): single crumb «الرئيسية» / Home and the greeting row —
// the only page with one. «صباح الخير يا سارة» (Riyadh hour < 12, else «مساء الخير»; Wave 7 D13) + date line
// «الأحد 4 رجب 1448 · 13 Dec 2026 · فرع العزيزية» (Hijri first, Gregorian in English LTR, current branch; «كل الفروع»
// when all branches are on). Actions: primary «سجّل حضور مريض» (tick-circle → Check-in dialog, code lookup, Wave 7
// map §2.1), outline «حجز جديد» (add → /bookings/new). 768: round tick-circle. Roles without the flow see them disabled
// with the tooltip; without bookings (coordinator, D3) there are none.
// Empty (59:6342 / EN 61:9842; set-up not complete or dev `?state=empty`): «أهلًا يا سارة» + «مستشفى طيبة · حسابكم
// جديد في نبضي», no actions.
import * as React from 'react'
import { useSearchParams } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { formatGregorian, formatHijri, weekdayName } from '@/lib/dates'
import { pick } from '@/lib/format'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { GreetingRow } from '@/components/portal/page-top'
import { CheckInDialog } from '@/components/portal/bookings/check-ins/check-in-dialog'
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

export function DashboardTop({ userName, branchName, allBranches, today, greeting = 'morning', facility, setupComplete = true, bookingsOn = true, checkIns = [] }) {
  const locale = useLocale()
  const t = useTranslations('dashboard')
  const tShell = useTranslations('shell')
  const resolve = useResolveAction('dashboard')
  const forcedEmpty = useSearchParams().get('state') === 'empty' && process.env.NODE_ENV !== 'production'
  const empty = forcedEmpty || !setupComplete
  const [checkIn, setCheckIn] = React.useState(false)
  const lookup = React.useCallback((id) => checkIns.find((b) => b.id === id), [checkIns])

  const first = (userName?.[locale] ?? '').replace(/^د\.\s*|^Dr\.\s*/, '').split(' ')[0]

  if (empty) {
    return (
      <>
        <DashboardCrumbs />
        <GreetingRow title={t('greeting', { name: first })} caption={t('caption', { facility: pick(facility, locale) })} />
      </>
    )
  }

  const branch = allBranches ? tShell('branch.all') : branchName?.[locale]
  const caption = (
    <>
      {weekdayName(today, locale, 'long')} {formatHijri(today, locale)} · <bdi dir="ltr">{formatGregorian(today, 'en')}</bdi>
      {branch ? ` · ${branch}` : null}
    </>
  )
  const primary = resolve(ACTIONS.primary)
  const actions = bookingsOn
    ? { secondary: resolve(ACTIONS.secondary), primary: primary.disabledReason ? primary : { ...primary, onClick: () => setCheckIn(true) } }
    : undefined
  return (
    <>
      <DashboardCrumbs />
      <GreetingRow title={t(`greetings.${greeting}`, { name: first })} caption={caption} actions={actions} />
      {bookingsOn && <CheckInDialog open={checkIn} onOpenChange={setCheckIn} lookup={lookup} />}
    </>
  )
}
