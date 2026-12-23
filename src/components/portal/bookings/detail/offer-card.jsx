'use client'

// v1.3 booking detail cards (file A).
//   <OfferCard> — waiting for the patient (Rayan, 116:29268 / 768 116:29774 · EN 122:31613 / 122:32492): title
//     «الأوقات اللي اقترحتها» + hours Countdown chip (Warning) «باقي 21 ساعة», hint «ريان يختار واحد منها أو يرفض…»,
//     the held times (bordered rows: time + «د. ريم الشهري · محجوز له لين يرد»), the held original, the refund line, the
//     note, then «ألغِ الحين» Destructive + «اسحب الاقتراح» Outline (AR primary rightmost, EN «Cancel now» last), and the
//     demo «جرّب رد المريض» controls (builder C; renders nothing outside the demo build).
//   <OfferOutcomeCard> — cancelled after the patient declined / didn't reply (Majed, 117:29837 / 117:30136 · EN
//     122:33175 / 122:33966): title + Success badge «رجع لمحفظة نبضي», five icon lines. The card / Tamara and the
//     expired variants are not drawn; they follow the activity and toast wording.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { cn } from '@/lib/utils'
import { postAction } from '@/lib/client/api'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { CountdownChip } from '@/components/portal/countdown-chip'
import { OfferDemoControls } from '@/components/portal/offer-demo-controls'
import { GatedButton, useAllowed } from '../requests/gated-button'
import { sexOf } from '../requests/format'
import { destKind, firstOf, useOfferFormat } from './offer-format'
import { useOfferToast } from './offer-toasts'

function IconLine({ icon, children }) {
  return (
    <p className="flex items-start gap-2 type-body-sm text-foreground">
      <Icon name={icon} size={16} className="mt-1 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="min-w-0">{children}</span>
    </p>
  )
}

/** The patient's payment method for a refund to the original method (only Tamara reads differently). */
function useMethod(booking, needed) {
  const [method, setMethod] = React.useState(null)
  React.useEffect(() => {
    if (!needed) return undefined
    let live = true
    postAction('/api/actions/bookings/offer-times', {
      id: booking.id,
      check: true,
    })
      .then((res) => live && setMethod(res?.money?.method ?? null))
      .catch(() => {})
    return () => {
      live = false
    }
  }, [booking.id, needed])
  return method
}

/** <OfferCard booking={joined, status awaiting-patient} serverNow onWithdraw onCancelNow /> */
export function OfferCard({ booking: b, serverNow, onWithdraw, onCancelNow, className }) {
  const t = useTranslations('bookings.offers.waiting')
  const f = useOfferFormat()
  const toast = useOfferToast()
  const offer = b.timeOffer
  const sex = sexOf(b.patient)
  const first = firstOf(b.patient, f.locale)
  const doctor = pick(b.doctor?.name, f.locale)
  const paid = b.payment === 'online' && (b.priceHalalas ?? 0) > 0
  const method = useMethod(b, paid && offer.refundDestination === 'original')
  const kind = destKind(offer.refundDestination, method)
  // Doctors, accountants and field staff see the badge and the times only (brief §10).
  const canAct = useAllowed('offer-time-booking')

  return (
    <Card className={['gap-4', className].filter(Boolean).join(' ')} data-tour="offer-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="type-title text-foreground">{t('title')}</h2>
        <span data-tour="offer-countdown" className="inline-flex">
          <CountdownChip deadline={offer.deadline} now={serverNow} format="hours" />
        </span>
      </div>
      <p className="type-body-sm text-muted-foreground">{t('hint', { first, sex, deadline: f.whenLong(offer.deadline) })}</p>
      <ul data-tour="offer-held-times" className="flex flex-col gap-2">
        {offer.times.map((x) => (
          <li key={x.startsAt} className="flex items-center gap-3 rounded-lg border border-border px-4 py-3">
            <Icon name="calendar-tick" size={20} className="shrink-0 text-primary" aria-hidden="true" />
            <span className="flex min-w-0 flex-col">
              <span className="type-label-sm text-foreground">
                <bdi>{f.whenShort(x.startsAt)}</bdi>
              </span>
              <span className="type-caption text-muted-foreground">{t('slotMeta', { doctor, sex })}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2">
        <IconLine icon="clock">{t('heldLine', { sex, when: f.whenLong(b.startsAt) })}</IconLine>
        {paid && offer.refundDestination && <IconLine icon="empty-wallet">{t(`refundLine.${kind}`, { sex, amount: f.money(b.priceHalalas) })}</IconLine>}
        {offer.note?.text && <IconLine icon="note-text">{t('noteLine', { note: offer.note.text })}</IconLine>}
      </div>
      {/* AR: «ألغِ الحين» rightmost (first in RTL); EN: "Cancel now" last (122:31613). */}
      {canAct && (
        <div className={cn('flex flex-wrap items-center justify-start gap-2', f.locale !== 'ar' && 'flex-row-reverse justify-end')}>
          <GatedButton data-tour="offer-cancel-now" flow="reschedule-cancel" variant="destructive" size="sm" onClick={onCancelNow}>
            <Icon name="close-circle" size={16} />
            {t('cancelNow')}
          </GatedButton>
          <GatedButton data-tour="offer-withdraw" flow="offer-time-booking" variant="outline" size="sm" onClick={onWithdraw}>
            <Icon name="refresh" size={16} />
            {t('withdraw')}
          </GatedButton>
        </div>
      )}
      {canAct && <OfferDemoControls offerId={offer.id} times={offer.times.map((x) => ({ label: f.whenShort(x.startsAt) }))} sex={sex} onAnswered={(json) => toast(json, b)} />}
    </Card>
  )
}

/** The cancel event the outcome reads (the last 'cancelled' activity). */
export const cancelEventOf = (b) => [...(b.activity ?? [])].reverse().find((a) => a.type === 'cancelled') ?? null

/** <OfferOutcomeCard booking={joined, cancelled after a declined / expired offer} /> */
export function OfferOutcomeCard({ booking: b, className }) {
  const t = useTranslations('bookings.offers.cancelled')
  const f = useOfferFormat()
  const how = b.timeOffer.status === 'expired' ? 'expired' : 'declined'
  const ev = cancelEventOf(b)
  const sex = sexOf(b.patient)
  const first = firstOf(b.patient, f.locale)
  const refund = ev?.refundHalalas ?? 0
  const kind = ev?.etaKey === 'tamara' ? 'tamara' : ev?.destination === 'wallet' ? 'wallet' : 'card'
  const channels = ev?.channels ?? []
  return (
    <Card className={['gap-4', className].filter(Boolean).join(' ')} data-tour="offer-outcome">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="type-title text-foreground">{t(`title.${how}`, { first, sex })}</h2>
        {refund > 0 && (
          <Badge variant="success" tone="soft">
            {t(`badge.${kind}`)}
          </Badge>
        )}
      </div>
      <div className="flex flex-col gap-3">
        <IconLine icon="close-circle">
          {t(`line1.${how}`, {
            first,
            sex,
            when: f.whenLong(b.startsAt),
            deadline: f.whenLong(b.timeOffer.deadline),
          })}
        </IconLine>
        {refund > 0 && <IconLine icon="empty-wallet">{t(`line2.${kind}`, { sex, amount: f.money(refund) })}</IconLine>}
        {refund > 0 && <IconLine icon="receipt-text">{t('line3')}</IconLine>}
        {channels.length > 0 && <IconLine icon="sms">{t('line4', { sex, channels: f.channelList(channels) })}</IconLine>}
        <IconLine icon="calendar-tick">{t('line5', { sex })}</IconLine>
      </div>
    </Card>
  )
}
