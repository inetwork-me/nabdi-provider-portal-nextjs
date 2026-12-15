'use client'

// Booking detail (27:9252 / EN 35:19695; WAVE2_MAP §2.5, §7.3–7.4). Page top = Wave 1 crumbs (last = booking id) +
// actions-only row («سجّل حضوره» primary · «غيّر الموعد» outline) wired to this page's dialogs.
// Status row (status badge · channel badge · id LTR), then main column (Booking details KV grid + patient note + card
// actions; Booking activity timeline) and a 380 side column (Patient · Payment · Send to patient).
// Below lg (768 frame 27:9586) one column: Details → Patient + Payment side by side → Send → Activity (the two column
// wrappers become `contents` and the cards take an `order`).
// Privacy: only `phoneMasked` is shown, never an e-mail address (brief §7.10).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Icon } from '@/components/icons'
import { formatMoney } from '@/lib/money'
import { pick } from '@/lib/format'
import { dayOf } from '@/lib/domain/bookings'
import { useBookingAction } from '@/hooks/use-booking-action'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { ActionsRow } from '@/components/portal/page-top'
import { useRouteTop } from '@/components/portal/pages/route-top'
import { StatusBadge } from '@/components/portal/status-badge'
import { ChannelBadge } from '@/components/portal/channel-badge'
import { SendToPatient } from '@/components/portal/send-to-patient'
import { VisitTimeline } from '@/components/portal/visit-timeline'
import { GatedButton, useAllowed } from '../requests/gated-button'
import { gregorianDay, hijriDay, hijriFromParts, initialsOf, isFemUser, nameOf, sexOf, useBookingFormat } from '../requests/format'
import { CheckInDialog } from '../check-ins/check-in-dialog'
import { CancelDialog } from './cancel-dialog'
import { RescheduleDialog } from './reschedule-dialog'
import { KeyValueGrid } from './key-value-grid'

const SEND_ORDER = ['sms', 'whatsapp', 'email', 'app']

function SectionTitle({ children }) {
  return <h2 className="type-title text-foreground">{children}</h2>
}

function IconLine({ icon, children }) {
  return (
    <div className="flex min-h-6 items-center gap-2 type-body-sm text-foreground">
      <Icon name={icon} size={16} className="shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="min-w-0">{children}</span>
    </div>
  )
}

/** booking: bookingById (patient with phoneMasked); users: { id: { name, title } } for the activity actors. */
export function BookingDetailView({ booking: b, users, serverNow }) {
  const t = useTranslations('bookings')
  const td = useTranslations('bookings.detail')
  const terr = useTranslations('bookings.errors')
  const f = useBookingFormat()
  const { locale } = f
  const top = useRouteTop()
  const canCheckIn = useAllowed('check-in')
  const canChange = useAllowed('reschedule-cancel')
  // «أرسل التفاصيل» runs `send-details`, which the server checks on the `new-booking` flow (doctor / accountant: 403).
  const canSend = useAllowed('new-booking')
  const { run } = useBookingAction()
  const tt = useTranslations('bookings.toasts.bookings')
  const [dialog, setDialog] = React.useState(null) // 'checkIn' | 'reschedule' | 'cancel'
  const forbidden = useTranslations('common.errors')('forbidden')

  const p = b.patient
  const open = ['confirmed', 'rescheduled'].includes(b.status) && !b.checkedInAt
  const isToday = dayOf(b.startsAt) === dayOf(serverNow)

  const actions = open
    ? {
        secondary: {
          label: t('actions.reschedule'),
          icon: 'calendar',
          onClick: () => setDialog('reschedule'),
          disabledReason: canChange ? undefined : forbidden,
        },
        primary: {
          label: t('actions.checkIn'),
          icon: 'tick-circle',
          onClick: () => setDialog('checkIn'),
          disabledReason: !canCheckIn ? forbidden : !isToday ? terr('notToday') : undefined,
        },
      }
    : null

  // Booking details
  const clinic = [pick(b.clinic?.specialty, locale), pick(b.clinic?.location, locale)].filter(Boolean).join(' · ')
  const requestedAt = b.requestedAt ?? b.createdAt
  const items = [
    { key: 'service', label: td('details.service'), value: `${pick(b.service?.name ?? b.service, locale)} · ${f.minutes(b.durationMin ?? 30)}` },
    { key: 'doctor', label: td('details.doctor'), value: pick(b.doctor?.name, locale) },
    { key: 'time', label: td('details.time'), value: `${hijriDay(b.startsAt, locale, { year: true })} · ${f.time(b.startsAt)}`, sub: gregorianDay(b.startsAt), subLtr: true },
    { key: 'clinic', label: td('details.clinic'), value: clinic || pick(b.clinic?.name, locale) },
    { key: 'through', label: td('details.bookedThrough'), value: t(`channel.bookedThrough.${b.channel}`) },
    requestedAt && { key: 'requested', label: td('details.requested'), value: `${hijriDay(requestedAt, locale, { year: true, weekday: false })} · ${f.time(requestedAt)}` },
  ].filter(Boolean)
  const note = pick(b.note?.patient, locale)

  // Activity
  const actor = (id) => users[id]
  const stepTitle = (a) => {
    const u = actor(a.by)
    const name = u ? pick(u.name, locale) : td('activity.someone')
    const fem = isFemUser(u) ? 'yes' : 'no'
    switch (a.type) {
      case 'requested':
        return td(`activity.requested.${b.channel}`)
      case 'created':
        return td('activity.created', { name, fem })
      case 'accepted':
        return td('activity.accepted', { name, fem })
      case 'confirmation-sent':
        return td('activity.confirmationSent', { channels: f.channelList(a.channels ?? []) })
      case 'details-sent':
        return td('activity.detailsSent', { channels: f.channelList(a.channels ?? []) })
      case 'reminder-sent':
        return td('activity.reminderSent')
      case 'rescheduled':
        return td('activity.rescheduled', { when: f.when(a.to ?? b.startsAt) })
      case 'cancelled':
        return td('activity.cancelled')
      case 'checked-in':
        return td('activity.checkedIn')
      case 'sent-in':
        return td('activity.sentIn')
      case 'finished':
        return td('activity.finished')
      case 'no-show':
        return td('activity.noShow')
      // Wave 3: leave / shift conflict moved the booking to a cover doctor; holiday / leave asked the patient to re-pick.
      case 'moved':
        return td('activity.moved', { from: actor(a.from) ? pick(actor(a.from).name, locale) : td('activity.someone'), to: actor(a.to) ? pick(actor(a.to).name, locale) : td('activity.someone') })
      case 'notice':
        return td('activity.notice', { channels: f.channelList(a.channels ?? []) })
      // Review S3: the holiday / leave behind the notice was removed or moved; the booking keeps its slot.
      case 'notice-cleared':
        return td('activity.noticeCleared')
      default:
        return a.type
    }
  }
  const steps = (b.activity ?? []).map((a, i) => ({
    key: `${a.type}-${i}`,
    title: stepTitle(a),
    sub: `${hijriDay(a.at, locale, { weekday: false })} · ${f.time(a.at)}`,
    state: i === 0 ? 'muted' : 'primary',
  }))

  // Payment
  const price = b.priceHalalas ?? 0
  const ins = b.payment === 'clinic' && p?.insurance ? p.insurance : null
  const covered = ins ? Math.round((price * ins.coverPct) / 100) : 0
  const patientPays = b.payment === 'clinic' ? price - covered : 0

  // Send to patient
  const ch = p?.channels ?? {}
  const sendChannels = SEND_ORDER.map((k) => {
    if (k === 'sms' || k === 'whatsapp') return { key: k, checked: true, detail: p?.phoneMasked, disabledReason: ch[k] ? undefined : td('send.noPhone') }
    if (k === 'email') return { key: k, checked: true, disabledReason: ch.email ? undefined : td('send.noEmail') }
    return { key: k, checked: true, detail: td('send.app'), disabledReason: ch.app ? undefined : td('send.noApp') }
  })
  const sendDetails = (keys) =>
    run(
      'send-details',
      { id: b.id, channels: keys },
      { success: (res) => [tt('detailsSent'), tt('detailsSentBody', { name: nameOf(p, locale), channels: f.channelList(res.channels ?? keys, { short: true }) })] },
    )

  return (
    <>
      <PageCrumbs items={top?.crumbs} />
      <ActionsRow actions={actions} />

      <div data-tour="booking-status" className="flex flex-wrap items-center gap-2" aria-label={td('details.title')}>
        <StatusBadge row={b} />
        <ChannelBadge channel={b.channel} />
        <span className="type-caption text-muted-foreground" dir="ltr">
          {b.id}
        </span>
      </div>

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-4">
          <Card className="order-1 gap-5 lg:order-none">
            <SectionTitle>{td('details.title')}</SectionTitle>
            <KeyValueGrid items={items} />
            <Separator />
            {note && (
              <div className="flex flex-col gap-1 rounded-lg bg-muted px-4 py-3">
                <span className="type-caption text-muted-foreground">{td('details.patientNote')}</span>
                <p className="type-body-sm text-foreground">{note}</p>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-start gap-2">
              {open && (
                <GatedButton data-tour="booking-cancel" flow="reschedule-cancel" variant="outline" size="sm" onClick={() => setDialog('cancel')}>
                  <Icon name="close-circle" size={16} />
                  {td('details.cancel')}
                </GatedButton>
              )}
              <Button variant="outline" size="sm" onClick={() => window.print()}>
                <Icon name="printer" size={16} />
                {td('details.print')}
              </Button>
            </div>
          </Card>

          <Card className="order-4 gap-5 lg:order-none">
            <SectionTitle>{td('activity.title')}</SectionTitle>
            <VisitTimeline steps={steps} connector label={td('activity.title')} />
          </Card>
        </div>

        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-4">
          <div className="order-2 grid gap-4 md:grid-cols-2 lg:order-none lg:grid-cols-1">
            <Card className="gap-4">
              <SectionTitle>{td('patient.title')}</SectionTitle>
              <div className="flex items-center gap-3">
                <Avatar initials={initialsOf(p, locale)} />
                <div className="flex min-w-0 flex-col">
                  <span className="truncate type-label text-foreground">{nameOf(p, locale)}</span>
                  <span className="truncate type-caption text-muted-foreground">
                    {td('patient.meta', { age: f.years(p?.age ?? 0), sex: td(sexOf(p) === 'f' ? 'patient.female' : 'patient.male'), file: p?.fileNo ?? '' })}
                  </span>
                </div>
              </div>
              {p?.phoneMasked && (ch.sms || ch.whatsapp) && (
                <IconLine icon="call">
                  <span className="sr-only">{td('patient.phone')}: </span>
                  <bdi dir="ltr">{p.phoneMasked}</bdi>
                </IconLine>
              )}
              <IconLine icon="sms">{ch.email ? td('patient.hasEmail') : td('patient.noEmail')}</IconLine>
              <IconLine icon="clock">
                {[td('patient.visits', { n: p?.visits?.count ?? 0, m: String(p?.visits?.count ?? 0) }), p?.visits?.lastHijri ? td('patient.lastVisit', { date: hijriFromParts(p.visits.lastHijri, locale) }) : null]
                  .filter(Boolean)
                  .join(' · ')}
              </IconLine>
              <SimpleTooltip label={td('patient.openFileSoon')}>
                <span tabIndex={0} role="button" aria-disabled="true" aria-label={`${td('patient.openFile')}. ${td('patient.openFileSoon')}`} className="flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <Button variant="outline" size="sm" disabled tabIndex={-1} aria-hidden="true" className="w-full">
                    {td('patient.openFile')}
                  </Button>
                </span>
              </SimpleTooltip>
            </Card>

            <Card className="gap-4">
              <div className="flex items-center justify-between gap-3">
                <SectionTitle>{td('payment.title')}</SectionTitle>
                <Badge variant={b.payment === 'clinic' ? 'warning' : 'success'} tone="soft">
                  {td(b.payment === 'clinic' ? 'payment.clinic' : 'payment.online')}
                </Badge>
              </div>
              <dl className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3 type-body-sm">
                  <dt className="text-muted-foreground">{td('payment.price')}</dt>
                  <dd className="text-foreground tabular-nums">{formatMoney(price, locale)}</dd>
                </div>
                {ins && (
                  <div className="flex items-center justify-between gap-3 type-body-sm">
                    <dt className="text-muted-foreground">{td('payment.insurance', { name: pick(ins.name, locale), pct: `${ins.coverPct}%` })}</dt>
                    <dd className="text-foreground tabular-nums">{formatMoney(-covered, locale)}</dd>
                  </div>
                )}
                <Separator />
                <div className="flex items-center justify-between gap-3">
                  <dt className="type-label text-foreground">{td('payment.patientPays')}</dt>
                  <dd className="type-title text-foreground tabular-nums">{formatMoney(patientPays, locale)}</dd>
                </div>
              </dl>
            </Card>
          </div>

          <SendToPatient
            className="order-3 lg:order-none"
            title={td('send.title')}
            description={td('send.sub')}
            channels={sendChannels}
            sendLabel={td('send.button')}
            printLabel={td('send.print')}
            layout="split"
            printAs="button"
            onSend={sendDetails}
            sendDisabledReason={canSend ? undefined : forbidden}
            onPrint={() => window.print()}
          />
        </div>
      </div>

      <CheckInDialog open={dialog === 'checkIn'} onOpenChange={(o) => !o && setDialog(null)} booking={b} />
      <RescheduleDialog booking={dialog === 'reschedule' ? b : null} serverNow={serverNow} onOpenChange={(o) => !o && setDialog(null)} />
      <CancelDialog booking={dialog === 'cancel' ? b : null} onOpenChange={(o) => !o && setDialog(null)} />
    </>
  )
}
