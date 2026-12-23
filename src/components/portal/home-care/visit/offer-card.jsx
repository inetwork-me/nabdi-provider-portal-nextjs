'use client'

// v1.3 visit offer cards on the Visit detail (brief §7.5), in place of the Map card «وين وصل»:
//   WaitingOfferCard  «الأوقات اللي اقترحتها» (AR 2092:20070 / 768 2092:20648 · EN 2098:22702 / 2098:23615): status Badge
//                     «بانتظار رد المريض» + hours countdown chip, desc «سعود يختار واحد أو يرفض. عنده لين اليوم 12:30 م.»,
//                     the held times (practitioner · vehicle · «محجوز لين يرد» + live coverage Badge), held / refund /
//                     note lines, «ألغِ الحين» Destructive + «اسحب الاقتراح» Outline (admin + coordinator only).
//   OfferOutcomeCard  a visit cancelled after the patient declined / didn't reply (Amal NB-HV-4863; not drawn for visits —
//                     builder gap fill on the booking «انلغى الموعد بعد ما رفض ريان» card, A 117:29837): reason line, the
//                     times that were held (muted), where the money went.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { CountdownChip } from '@/components/portal/countdown-chip'
import { VisitStatusBadge } from '@/components/portal/home-care/shared'
import { CoverageBadge } from '@/components/portal/home-care/vehicles/coverage-badge'
import { IconLine } from './cancel-options-dialog'
import { sexOf, useOfferFormat } from './offer-format'

function TimeRow({ time, meta, badge, muted = false }) {
  return (
    <li className={cn('flex min-w-0 flex-wrap items-center gap-3 rounded-lg border border-border p-4 max-sm:gap-y-2', muted && 'bg-muted/40')}>
      <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-md', muted ? 'bg-muted text-muted-foreground' : 'bg-secondary text-secondary-foreground')} aria-hidden="true">
        <Icon name="calendar-1" size={16} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={cn('type-label', muted ? 'text-muted-foreground' : 'text-foreground')}>
          <bdi>{time}</bdi>
        </span>
        <span className="type-caption text-muted-foreground">
          <bdi>{meta}</bdi>
        </span>
      </span>
      {badge && <span className="flex shrink-0 max-sm:basis-full max-sm:ps-11">{badge}</span>}
    </li>
  )
}

/** The waiting card. canAct = role may withdraw / cancel (flow offer-time-visit). */
export function WaitingOfferCard({ visit, offer, now, today, canAct, onCancelNow, onWithdraw, children }) {
  const t = useTranslations('homeCare.offers.waiting')
  const locale = useLocale()
  const f = useOfferFormat(today)
  const sex = sexOf(visit.patient)
  const prac = visit.practitioner
  const first = f.first(visit.patient?.name)
  const money = offer.money ?? {}
  const refundKey = !money.paidOnline || !offer.refundDestination ? null : offer.refundDestination === 'wallet' ? 'wallet' : money.method === 'tamara' ? 'tamara' : 'card'
  const note = offer.note?.text ?? null
  const cancelBtn = (
    <Button key="cancel" variant="destructive" onClick={onCancelNow} className="max-sm:h-12 max-sm:w-full">
      <Icon name="close-circle" size={16} />
      {t('cancelNow')}
    </Button>
  )
  const withdrawBtn = (
    <Button key="withdraw" data-tour="visit-offer-withdraw" variant="outline" onClick={onWithdraw} className="max-sm:h-12 max-sm:w-full">
      <Icon name="refresh-2" size={16} />
      {t('withdraw')}
    </Button>
  )
  // AR: primary rightmost = first in the RTL row; EN: primary last (Figma 2098:22702, row reversed). Stacked below 640,
  // primary first in both.
  const rowClass = locale === 'ar' ? 'sm:flex-row' : 'sm:flex-row-reverse sm:justify-end'
  return (
    <Card data-tour="visit-offer-held-times" className="gap-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="type-title text-foreground">{t('title')}</h2>
        <span className="flex flex-wrap items-center gap-2">
          <VisitStatusBadge row={visit} />
          <CountdownChip deadline={offer.deadline} now={now} format="hours" />
        </span>
      </div>
      <p className="type-body-sm text-muted-foreground">{t('desc', { first, sex, deadline: f.deadlineLong(offer.deadline) })}</p>
      <ul className="flex flex-col gap-3">
        {offer.times.map((o) => (
          <TimeRow
            key={`${o.date}-${o.time}`}
            time={`${f.day(o.date)} · ${f.time(o.time)}`}
            meta={t('rowMeta', { practitioner: f.name(o.practitioner?.name ?? ''), vehicle: o.vehicleCode ?? '', sex })}
            badge={o.coverage ? <CoverageBadge coverage={o.coverage} className="shrink-0" /> : null}
          />
        ))}
      </ul>
      <div className="flex flex-col gap-2">
        <IconLine icon="clock">{t(prac ? 'heldLine' : 'heldLineNoPrac', { sex, when: f.when(visit.date, visit.time), pracFirst: prac ? f.first(prac.name) : '' })}</IconLine>
        {refundKey && <IconLine icon="empty-wallet">{t(`refundLine.${refundKey}`, { sex, amount: f.money(money.amountHalalas), method: f.method(money.method) })}</IconLine>}
        {note && (
          <IconLine icon="note-text">
            <bdi>{t('noteLine', { note })}</bdi>
          </IconLine>
        )}
      </div>
      {canAct && (
        <div className={cn('flex flex-col gap-2 sm:flex-wrap sm:items-center', rowClass)}>
          {cancelBtn}
          {withdrawBtn}
        </div>
      )}
      {children}
    </Card>
  )
}

/** The cancelled-after-offer card (declined / expired). */
export function OfferOutcomeCard({ visit, offer, today }) {
  const t = useTranslations('homeCare.offers.cancelled')
  const f = useOfferFormat(today)
  const sex = sexOf(visit.patient)
  const first = f.first(visit.patient?.name)
  const money = offer.money ?? {}
  const dest = offer.refund?.destination ?? offer.refundDestination
  const refundKey = !money.amountHalalas ? null : dest === 'wallet' ? 'wallet' : money.method === 'tamara' ? 'tamara' : 'card'
  return (
    <Card data-tour="visit-offer-outcome" className="gap-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="type-title text-foreground">{t('title')}</h2>
        <VisitStatusBadge row={visit} />
      </div>
      <p className="type-body-sm text-muted-foreground">{t(offer.status === 'expired' ? 'expired' : 'declined', { first, sex, deadline: f.deadline(offer.deadline) })}</p>
      <ul className="flex flex-col gap-3">
        {offer.times.map((o) => (
          <TimeRow
            key={`${o.date}-${o.time}`}
            muted
            time={`${f.day(o.date)} · ${f.time(o.time)}`}
            meta={t('rowMeta', { practitioner: f.name(o.practitioner?.name ?? ''), vehicle: o.vehicleCode ?? '' })}
          />
        ))}
      </ul>
      {refundKey && (
        <IconLine icon={refundKey === 'wallet' ? 'empty-wallet' : 'card'}>
          {t(`refund.${refundKey}`, { sex, amount: f.money(money.amountHalalas), method: f.method(money.method) })}
        </IconLine>
      )}
    </Card>
  )
}
