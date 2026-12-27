'use client'

// Today's check-ins board (23:8535 / EN 35:17861; WAVE2_MAP §2.4, §8.2–8.3): 3 columns (stacked below lg), each a
// muted panel with head (Title + count Badge secondary + Caption sub) and patient cards.
// Card: Avatar + name + meta, then channel badge + time chip, then buttons (equal width, full width on one).
// Chips (composed from Badge, pill like the CountdownChip): late destructive · soon info · waiting warning ≥ 20 min
// else info · in session success. Minutes re-derive every second from the demo clock (useDemoNow).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Link } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { lateMinutes, noShowAllowed, sessionMinutes, soonMinutes, waitTone, waitingMinutes } from '@/lib/domain/bookings'
import { primaryRightmost } from '@/lib/reading-order'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ChannelBadge } from '@/components/portal/channel-badge'
import { GatedButton } from '../requests/gated-button'
import { initialsOf, nameOf, sexOf, useBookingFormat } from '../requests/format'
import { pick } from '@/lib/format'

/** Pill chip with a clock icon (late / soon / waiting / in session). */
export function TimeChip({ tone, children }) {
  return (
    <Badge variant={tone} tone="soft" className="h-7 gap-1 rounded-full px-2.5" data-tone={tone}>
      <Icon name="clock" size={14} aria-hidden="true" />
      <span>{children}</span>
    </Badge>
  )
}

function Column({ id, tour, title, sub, count, children, empty }) {
  return (
    <section aria-labelledby={id} data-tour={tour} className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-background p-4">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <h2 id={id} className="type-title text-foreground">
            {title}
          </h2>
          <Badge variant="secondary" tone="soft" className="tabular-nums">
            {count}
          </Badge>
        </div>
        <p className="type-caption text-muted-foreground">{sub}</p>
      </div>
      {count ? <ul className="flex flex-col gap-3">{children}</ul> : <p className="py-6 text-center type-caption text-muted-foreground">{empty}</p>}
    </section>
  )
}

function PatientCard({ b, meta, chip, actions, tour }) {
  const f = useBookingFormat()
  const name = nameOf(b.patient, f.locale)
  return (
    <li>
      <Card data-slot="check-in-card" data-id={b.id} className="gap-3 md:p-4">
        <div className="flex items-center gap-3">
          <Avatar initials={initialsOf(b.patient, f.locale)} />
          <div className="flex min-w-0 flex-1 flex-col">
            <Link data-tour={tour} href={`/bookings/${b.id}`} className="truncate rounded-sm type-label text-foreground outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
              {name}
            </Link>
            <span className="truncate type-caption text-muted-foreground">{meta}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ChannelBadge channel={b.channel} />
          {chip}
        </div>
        {actions && <div className="flex items-center gap-2 *:min-w-0 *:flex-1">{actions}</div>}
      </Card>
    </li>
  )
}

/**
 * board = { expected, waiting, inSession } from todayFor; now = demo Date.
 * onCheckIn(b), onNoShow(b, lateMin), onSendIn(b), onFinish(b), pendingId.
 */
export function Board({ board, now, pendingId, onCheckIn, onNoShow, onSendIn, onFinish }) {
  const t = useTranslations('bookings.checkIns')
  const f = useBookingFormat()
  const { locale } = f
  const doc = (b) => pick(b.doctor?.name, locale)
  const order = (nodes) => primaryRightmost(nodes.filter(Boolean), locale)
  const full = 'w-full'
  // Wave 7 tour anchors: the first card that shows each button (data-tour only).
  const firstCheckIn = board.expected[0]?.id
  const firstNoShow = board.expected.find((b) => noShowAllowed(b, now))?.id
  const sessions = [...board.inSession].sort((a, b) => String(b.sessionStartedAt ?? '').localeCompare(String(a.sessionStartedAt ?? '')))
  const firstCase = sessions.find((b) => b.caseId)?.id
  // V1.4 tour anchors (data-tour only): the first expected patient's name, the first Send in / Finish buttons.
  const firstWaiting = board.waiting[0]?.id
  const firstSession = sessions[0]?.id

  return (
    // Columns stretch to the tallest one (equal-height rule, 23:8535); stacked below lg.
    <div className="grid gap-4 lg:grid-cols-3">
      <Column id="col-expected" tour="board-expected" title={t('columns.expected.title')} sub={t('columns.expected.sub')} count={board.expected.length} empty={t('emptyColumn')}>
        {board.expected.map((b) => {
          const late = lateMinutes(b, now)
          const soon = soonMinutes(b, now)
          const canNoShow = noShowAllowed(b, now)
          const sex = sexOf(b.patient)
          return (
            <PatientCard
              key={b.id}
              b={b}
              tour={b.id === firstCheckIn ? 'board-patient' : undefined}
              meta={`${f.time(b.startsAt)} · ${doc(b)}`}
              chip={late > 0 ? <TimeChip tone="destructive">{t('late', { time: f.minutes(late) })}</TimeChip> : soon ? <TimeChip tone="info">{t('soon', { time: f.minutes(soon) })}</TimeChip> : null}
              actions={order([
                canNoShow && (
                  <GatedButton key="ns" data-tour={b.id === firstNoShow ? 'board-noshow' : undefined} flow="no-show" variant="outline" className={full} wrapperClassName="flex" onClick={() => onNoShow(b, late)}>
                    {t('noShow')}
                  </GatedButton>
                ),
                <GatedButton key="ci" data-tour={b.id === firstCheckIn ? 'board-checkin' : undefined} flow="check-in" className={full} wrapperClassName="flex" onClick={() => onCheckIn(b)}>
                  {t('checkIn', { sex })}
                </GatedButton>,
              ])}
            />
          )
        })}
      </Column>

      <Column id="col-waiting" tour="board-waiting" title={t('columns.waiting.title')} sub={t('columns.waiting.sub')} count={board.waiting.length} empty={t('emptyColumn')}>
        {board.waiting.map((b) => {
          const w = waitingMinutes(b, now)
          const sex = sexOf(b.patient)
          const walkIn = Boolean(b.unscheduled)
          return (
            <PatientCard
              key={b.id}
              b={b}
              meta={`${walkIn ? t('walkIn') : t('booked', { sex, time: f.time(b.startsAt) })} · ${doc(b)}`}
              chip={<TimeChip tone={waitTone(w)}>{t('waitingFor', { sex, time: f.minutes(w) })}</TimeChip>}
              actions={
                <GatedButton data-tour={b.id === firstWaiting ? 'board-sendin' : undefined} flow="check-in" className={full} wrapperClassName="flex" loading={pendingId === b.id} onClick={() => onSendIn(b)}>
                  {t('sendIn', { sex })}
                </GatedButton>
              }
            />
          )
        })}
      </Column>

      <Column id="col-session" tour="board-insession" title={t('columns.inSession.title')} sub={t('columns.inSession.sub')} count={board.inSession.length} empty={t('emptyColumn')}>
        {/* Latest session first, as drawn (Mohammed 10:32 above Rahaf 10:05). */}
        {sessions.map((b) => {
          const m = sessionMinutes(b, now)
          return (
            <PatientCard
              key={b.id}
              b={b}
              meta={[doc(b), b.room ? t('room', { room: b.room }) : null].filter(Boolean).join(' · ')}
              chip={<TimeChip tone="success">{t('inFor', { time: f.minutes(m) })}</TimeChip>}
              actions={order([
                <GatedButton key="fin" data-tour={b.id === firstSession ? 'board-finish' : undefined} flow="check-in" variant="outline" className={full} wrapperClassName="flex" loading={pendingId === b.id} onClick={() => onFinish(b)}>
                  {t('finish')}
                </GatedButton>,
                b.caseId && (
                  <Button key="case" asChild data-tour={b.id === firstCase ? 'board-case' : undefined} className={cn(full)}>
                    <Link href={`/bookings/cases/${b.caseId}`}>
                      <Icon name="document-text" size={16} />
                      {t('case')}
                    </Link>
                  </Button>
                ),
              ])}
            />
          )
        })}
      </Column>
    </div>
  )
}
