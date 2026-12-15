'use client'

// Request card (New requests 17:6251 / EN 33:11390; WAVE2_MAP §2.1, §8.1). DS Card p-5 + Avatar 40 + CountdownChip,
// Separator, 3 icon lines (health* · calendar · wallet-money), footer of 2 equal buttons.
// Button order (lead decision): the primary «قبول» is rightmost in Arabic (Figma AR draws it on the left), last in EN.
// *Figma names the first icon `stethoscope`; the Nabdi icon set has no such glyph, `health` is the drawn pulse square.
// Phone 390 (v1.1 #18 rules, §6d): the countdown wraps under the person (indented past the 40 px avatar), texts wrap.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Icon } from '@/components/icons'
import { formatMoney } from '@/lib/money'
import { primaryRightmost } from '@/lib/reading-order'
import { Avatar } from '@/components/ui/avatar'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { CountdownChip } from '@/components/portal/countdown-chip'
import { GatedButton } from './gated-button'
import { initialsOf, nameOf, useBookingFormat } from './format'
import { pick } from '@/lib/format'
import { cn } from '@/lib/utils'
import { FOCUS_RING } from '@/lib/focus-param'

function Line({ icon, children }) {
  return (
    <div className="flex min-h-6 items-center gap-2 type-body-sm text-foreground">
      <Icon name={icon} size={16} className="shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="min-w-0">{children}</span>
    </div>
  )
}

/** request: joined row from requestsFor (patient, doctor, deadline). serverNow: ISO (chip ticks from it); now: demo Date. */
// tour: the first card carries the reply-request tour anchors (Wave 7, data-tour only).
export function RequestCard({ request, serverNow, now, pending, expired = false, focused = false, tour = false, onAccept, onDecline, onExpire }) {
  const t = useTranslations('bookings')
  // Window ran out on screen: the card stays (the server, sidebar badge and KPIs still count it until the next read)
  // with the chip «خلصت المهلة» and both replies disabled with the reason.
  const expiredReason = expired ? t('errors.requestExpired') : undefined
  const f = useBookingFormat()
  const { locale } = f
  const p = request.patient
  const name = nameOf(p, locale)
  const meta = [f.years(p?.age ?? 0), t(`channel.via.${request.channel}`), p?.guardian ? t('requests.guardian') : null].filter(Boolean).join(' · ')
  const service = `${pick(request.service, locale)} · ${pick(request.doctor?.name, locale)}`
  const price = `${formatMoney(request.priceHalalas, locale, { inline: true })} · ${t(`channel.payment.${request.payment}`)}`
  const buttons = primaryRightmost(
    [
      <GatedButton key="d" flow="reply-request" variant="outline" className="w-full" wrapperClassName="flex-1" onClick={onDecline} disabled={pending} reason={expiredReason} aria-label={t('requests.declineLabel', { name })}>
        {t('requests.decline')}
      </GatedButton>,
      <GatedButton key="a" flow="reply-request" className="w-full" wrapperClassName="flex-1" onClick={onAccept} loading={pending} reason={expiredReason} aria-label={t('requests.acceptLabel', { name })}>
        <Icon name="tick-circle" size={16} />
        {t('requests.accept')}
      </GatedButton>,
    ].map((b) => (
      <div key={b.key} data-tour={tour ? (b.key === 'a' ? 'request-accept' : 'request-decline') : undefined} className="flex min-w-0 flex-1 *:flex-1">
        {b}
      </div>
    )),
    locale,
  )

  return (
    <Card
      data-slot="request-card"
      data-id={request.id}
      data-focus-id={request.id}
      data-expired={expired || undefined}
      aria-current={focused || undefined}
      className={cn('h-full gap-4 md:p-5', focused && FOCUS_RING)}
      aria-label={name}
      role="group"
    >
      <div className="flex items-center gap-3 max-sm:flex-wrap max-sm:gap-y-1.5">
        <Avatar initials={initialsOf(p, locale)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="type-label text-foreground sm:truncate">{name}</span>
          <span className="type-caption text-muted-foreground sm:truncate">{meta}</span>
        </div>
        <span data-tour={tour ? 'request-countdown' : undefined} className="flex shrink-0 max-sm:basis-full max-sm:ps-13">
          <CountdownChip deadline={request.deadline} now={serverNow} urgentBelowSec={300} onExpire={onExpire} />
        </span>
      </div>
      <Separator />
      <div className="flex flex-col gap-2.5">
        <Line icon="health">{service}</Line>
        <Line icon="calendar">
          <span>{f.whenRelative(request.startsAt, now)}</span>
        </Line>
        <Line icon="wallet-money">
          <span>{price}</span>
        </Line>
      </div>
      <div className="mt-auto flex items-center gap-3 pt-2">{buttons}</div>
    </Card>
  )
}
