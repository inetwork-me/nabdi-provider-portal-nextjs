'use client'

// «بانتظار ردك» (Awaiting 56:5480 / EN 61:6807; map §2.3, Q4). Head + Warning badge «4 طلبات» (live total), the SLA
// note, the 3 nearest requests: Avatar · name · «{service} · {day} · {time}» · CountdownChip «باقي 3 د» (minutes;
// red under 5 min, amber before, as on Bookings), then Decline (outline) + Accept (primary, tick-circle; rightmost in
// Arabic). From 1024 the card is half width → the buttons sit under the row, two equal halves (as drawn); at 768 the
// card is full width → inline: avatar · name · buttons · chip at the row end (768 frame 56:5989 / EN 61:7995; the
// avatar/name group turns `contents` so the chip can take the last place); below 768 under the row again.
// Accept = bookings/accept → toast «قبلت الحجز» «أرسلنا التأكيد للمريض.» (59:7175); Decline → the Bookings
// DeclineDialog (59:7135) → toast info «رفضت الطلب» (59:7178). A row whose window runs out drops on the tick.
// Foot outline «كل الطلبات الجديدة» → /bookings. 0 requests → Empty block (builder copy).
// Phone 390 (89:11455 / EN 92:37010): the countdown sits under the person's text, the buttons under that at their
// own width (start-aligned), and the texts wrap instead of truncating.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Icon } from '@/components/icons'
import { primaryRightmost } from '@/lib/reading-order'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Empty } from '@/components/ui/empty'
import { Separator } from '@/components/ui/separator'
import { CountdownChip } from '@/components/portal/countdown-chip'
import { useBookingAction } from '@/hooks/use-booking-action'
import { DeclineDialog } from '@/components/portal/bookings/requests/decline-dialog'
import { GatedButton } from '@/components/portal/bookings/requests/gated-button'
import { initialsOf, nameOf } from '@/components/portal/bookings/requests/format'
import { CardFoot, CardHead, DashCard, GatedLink, useDashFormat } from './card-bits'

export function AwaitingCard({ data, now }) {
  const t = useTranslations('dashboard.awaiting')
  const tb = useTranslations('bookings.requests')
  const tt = useTranslations('bookings.toasts.bookings')
  const f = useDashFormat()
  const { run } = useBookingAction()
  const [gone, setGone] = React.useState(() => new Set())
  const [pendingId, setPendingId] = React.useState(null)
  const [declining, setDeclining] = React.useState(null)
  const hide = React.useCallback((id) => setGone((s) => new Set(s).add(id)), [])

  const rows = data.rows.filter((r) => !gone.has(r.id))
  const total = Math.max(0, data.total - gone.size)

  const accept = async (r) => {
    setPendingId(r.id)
    const res = await run('accept', { id: r.id }, { success: [tt('accepted'), tt('acceptedBody')] })
    setPendingId(null)
    if (res) hide(r.id)
  }

  return (
    <DashCard data-slot="dashboard-awaiting" aria-labelledby="dash-awaiting">
      <CardHead
        id="dash-awaiting"
        title={t('title')}
        end={
          total > 0 && (
            <Badge variant="warning">
              {t('badge', { count: total })}
            </Badge>
          )
        }
      />
      {rows.length ? (
        <>
          <p className="type-caption text-muted-foreground">{t('note')}</p>
          <ul className="flex flex-col">
            {rows.map((r) => {
              const name = nameOf(r.patient, f.locale)
              const buttons = primaryRightmost(
                [
                  <GatedButton key="d" flow="reply-request" variant="outline" size="sm" className="w-full" wrapperClassName="w-full" disabled={pendingId === r.id} onClick={() => setDeclining(r)} aria-label={tb('declineLabel', { name })}>
                    {t('decline')}
                  </GatedButton>,
                  <GatedButton key="a" flow="reply-request" size="sm" className="w-full" wrapperClassName="w-full" loading={pendingId === r.id} onClick={() => accept(r)} aria-label={tb('acceptLabel', { name })}>
                    <Icon name="tick-circle" size={16} />
                    {t('accept')}
                  </GatedButton>,
                ].map((b) => (
                  <div key={b.key} className="flex min-w-0 flex-1 max-sm:flex-none md:max-lg:flex-none">
                    {b}
                  </div>
                )),
                f.locale,
              )
              return (
                <li key={r.id} data-id={r.id}>
                  <Separator />
                  <div className="flex flex-col gap-3 py-4 md:max-lg:flex-row md:max-lg:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-3 max-sm:items-start md:max-lg:contents">
                      <Avatar initials={initialsOf(r.patient, f.locale)} />
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="type-label text-foreground sm:truncate">{name}</span>
                        <span className="type-caption text-muted-foreground sm:truncate">
                          {t('row', { service: f.pick(r.service), day: f.relDay(r.startsAt, now, t), time: f.time(r.startsAt) })}
                        </span>
                        {/* < 640: the countdown under the person (the row-end chip below hides). */}
                        <CountdownChip deadline={r.deadline} now={now} format="minutes" onExpire={() => hide(r.id)} className="mt-1.5 self-start sm:hidden" />
                      </div>
                      <CountdownChip deadline={r.deadline} now={now} format="minutes" onExpire={() => hide(r.id)} className="max-sm:hidden md:max-lg:order-last" />
                    </div>
                    <div className="flex items-center gap-3 max-sm:gap-2 md:max-lg:shrink-0 md:max-lg:gap-2">
                      {buttons}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      ) : (
        <Empty icon="timer-1" title={t('empty.title')} description={t('empty.body')} className="flex-1 justify-center" />
      )}
      <CardFoot>
        <GatedLink href="/bookings">{t('all')}</GatedLink>
      </CardFoot>
      <DeclineDialog request={declining} onOpenChange={(o) => !o && setDeclining(null)} onDone={hide} />
    </DashCard>
  )
}
