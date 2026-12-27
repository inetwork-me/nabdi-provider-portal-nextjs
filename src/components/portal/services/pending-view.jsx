'use client'

// Pending review tab (2018:1187 / EN 2023:6249; 768 2018:1835 / 2023:7044; map §2.7). Info note, then one card per
// open Nabdi request (pending + declined), 3 per row from lg, equal height (actions pinned to the bottom); one per row
// below lg (heights hug). Card: title + type Badge · «أرسلتها سارة العتيبي · 2 رجب 1448» · change box (muted) ·
// optional decline reason (Alert destructive) · status timeline · actions (Buttons sm, end-aligned; primary rightmost in
// AR). Actions: new → «اسحب الطلب» + «عدّل الطلب» (Add service sheet); price → «اسحب الطلب» + «عدّل الطلب» (Edit price
// dialog, map flag); declined → «احذفها» + «عدّل وأرسل من جديد» (primary, sheet prefilled).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Icon } from '@/components/icons'
import { primaryRightmost } from '@/lib/reading-order'
import { formatAmount } from '@/lib/money'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { VisitTimeline } from '@/components/portal/visit-timeline'
import { RequestTypeBadge } from './shared/service-badges'
import { RightButton } from './shared/right-button'
import { isFem, useServicesFormat } from './shared/format'
import { useServices } from './overlays'

function Row({ label, children }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="type-body-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-end type-label-sm text-foreground">{children}</dd>
    </div>
  )
}

function RequestCard({ card, tour = false }) {
  const t = useTranslations('services')
  const tp = useTranslations('services.pending')
  const tc = useTranslations('common.errors')
  const locale = useLocale()
  const f = useServicesFormat()
  const svc = useServices()
  const { request: r, service, type, sentBy } = card
  const proposed = r.proposed ?? {}
  const name = f.name(service.name)
  const fem = isFem(sentBy) ? 'yes' : 'no'
  const sender = f.name(sentBy?.name) || '—'
  const isPrice = r.type === 'price'
  const forbidden = service.rights?.edit ? undefined : tc('forbidden')

  const steps = [
    { key: 'sent', title: tp(isPrice ? 'timeline.sentPrice' : 'timeline.sentNew', { fem }), sub: f.when(r.sentAt), state: 'done' },
    type === 'declined'
      ? { key: 'decision', title: tp('timeline.declined'), sub: r.decidedAt ? f.when(r.decidedAt) : '', state: 'done' }
      : { key: 'review', title: tp(isPrice ? 'timeline.reviewPrice' : 'timeline.reviewNew'), sub: tp('timeline.replyBy', { date: f.day(r.replyBy) }), state: 'warning' },
    type !== 'declined' && {
      key: 'live',
      title: tp(isPrice ? 'timeline.livePrice' : 'timeline.liveNew'),
      sub: tp(isPrice ? 'timeline.livePriceSub' : 'timeline.liveNewSub'),
      state: 'upcoming',
    },
  ].filter(Boolean)

  const actions =
    type === 'declined'
      ? [
          <RightButton key="delete" data-tour={tour ? 'request-delete' : undefined} variant="outline" size="sm" reason={forbidden} onClick={() => svc.openDelete(service)}>
            {tp('actions.delete')}
          </RightButton>,
          <RightButton key="resend" data-tour={tour ? 'request-resend' : undefined} size="sm" reason={forbidden} onClick={() => svc.openAdd({ mode: 'resend', service })}>
            {tp('actions.resend')}
          </RightButton>,
        ]
      : [
          <RightButton key="withdraw" data-tour={tour ? 'request-withdraw' : undefined} variant="outline" size="sm" reason={forbidden} onClick={() => svc.openWithdraw(service, r)}>
            {tp('actions.withdraw')}
          </RightButton>,
          <RightButton key="edit" data-tour={tour ? 'request-edit' : undefined} variant="outline" size="sm" reason={forbidden} onClick={() => (isPrice ? svc.openPrice(service) : svc.openAdd({ mode: 'edit', service }))}>
            {tp('actions.editRequest')}
          </RightButton>,
        ]

  return (
    <Card data-tour={tour ? { new: 'request-card-new', price: 'request-card-price', declined: 'request-card-declined' }[type] : undefined} className="h-full gap-3.5 p-6 md:p-6" aria-labelledby={`req-${r.id}`}>
      <div className="flex items-start justify-between gap-3">
        <h2 id={`req-${r.id}`} className="type-title text-foreground">
          {name}
        </h2>
        <RequestTypeBadge type={type} className="shrink-0" />
      </div>
      <p className="-mt-1.5 type-caption text-muted-foreground">{tp(`sentBy.${isPrice ? 'price' : 'new'}`, { fem, name: sender, date: f.day(r.sentAt, { year: true }) })}</p>

      <dl className="flex flex-col gap-2 rounded-lg bg-muted p-3">
        {isPrice ? (
          <>
            <div className="flex flex-wrap items-center gap-2" aria-label={tp('priceChange', { from: f.money(r.fromHalalas, { inline: true }), to: f.money(r.toHalalas, { inline: true }) })} role="group">
              <span className="type-body-sm text-muted-foreground line-through">
                <bdi>{f.money(r.fromHalalas)}</bdi>
              </span>
              <Icon name="arrow-right" size={16} className="text-muted-foreground" aria-hidden="true" />
              <span className="type-label text-foreground tabular-nums">
                <bdi>{f.money(r.toHalalas)}</bdi>
              </span>
              <Badge variant="warning" tone="soft">
                <bdi dir="ltr">{f.change(r.changePct)}</bdi>
              </Badge>
            </div>
            <Row label={tp('rows.allowed')}>{tp('rows.allowedValue')}</Row>
            {r.reason && <Row label={tp('rows.reason')}>{f.name(r.reason)}</Row>}
            <Row label={tp('rows.booked')}>
              {tp('rows.bookedValue', { n: card.keptBookings, m: String(card.keptBookings), price: formatAmount(r.fromHalalas, { decimals: 'auto' }) })}
            </Row>
          </>
        ) : (
          <>
            <Row label={tp('rows.category')}>{t(`category.${proposed.category ?? service.category}`)}</Row>
            {type !== 'declined' && <Row label={tp('rows.visitType')}>{t(`visitType.${proposed.visitType ?? service.visitType ?? 'clinic'}`)}</Row>}
            {type !== 'declined' && <Row label={tp('rows.duration')}>{f.minutes(proposed.durationMin ?? service.durationMin)}</Row>}
            <Row label={tp('rows.price')}>
              <bdi>{f.money(proposed.priceHalalas ?? r.toHalalas ?? service.priceHalalas)}</bdi>
            </Row>
          </>
        )}
      </dl>

      {type === 'declined' && r.nabdiReason && (
        <Alert variant="destructive" icon="info-circle">
          <AlertTitle>{f.name(r.nabdiReason)}</AlertTitle>
        </Alert>
      )}

      <VisitTimeline steps={steps} label={tp('timelineLabel')} />

      <div className="mt-auto flex flex-wrap items-center justify-end gap-2 pt-2">{primaryRightmost(actions, locale)}</div>
    </Card>
  )
}

const TYPE_ORDER = { new: 0, price: 1, declined: 2 }
const seq = (id) => Number(String(id).split('-').pop()) || 0

export function PendingView({ data }) {
  const tp = useTranslations('services.pending')
  // Drawn order (2018:1832): new services, then price changes, then declined; newest first inside each group.
  // A resent service keeps its old declined request: show only the newest request per service (contract gap).
  const latest = new Map()
  for (const c of data.cards) {
    const cur = latest.get(c.service.id)
    if (!cur || c.request.sentAt > cur.request.sentAt || (c.request.sentAt === cur.request.sentAt && seq(c.request.id) > seq(cur.request.id))) latest.set(c.service.id, c)
  }
  const cards = [...latest.values()].sort((a, b) => TYPE_ORDER[a.type] - TYPE_ORDER[b.type] || b.request.sentAt.localeCompare(a.request.sentAt))
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Alert variant="info">
        <AlertTitle>{tp('note')}</AlertTitle>
      </Alert>
      {cards.length ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {cards.map((c, i) => (
            <RequestCard key={c.request.id} card={c} tour={cards.findIndex((x) => x.type === c.type) === i} />
          ))}
        </div>
      ) : (
        <Card className="items-center justify-center px-6 py-16">
          <Empty icon="timer-1" title={tp('empty.title')} description={tp('empty.body')} className="max-w-[420px]" />
        </Card>
      )}
    </div>
  )
}
