'use client'

// Schedule › Doctor schedule (AR 2012:2994 · 768 2012:3661 · EN 2016:13652 / 2016:14458; WAVE3_MAP §2.5, §5.5).
// Top: crumbs Home › Schedule & availability › <staff name>; actions-only row «أضف إجازة» (Outline, calendar-1) ·
// «عدّل الدوام» (Default, edit-2); below 1024 the round edit-2 only.
// Body: 4 equal Stat Cards (hours · booked of capacity · fill % + busiest day · next leave), then a main column
// (Weekly shifts, Today's slots) and a 340 side column at the end (Profile, Leave). Below 1024 one column in the drawn
// order: Profile → Weekly → Today → Leave. Every number comes from staffDetail(). Non-doctors: no slots card and no
// slot-length row. Patients never appear here (counts only).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { addDays, weekdayName } from '@/lib/dates'
import { pick } from '@/lib/format'
import { Link, useRouter } from '@/i18n/navigation'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { StatCard } from '@/components/nabdi/stat-card'
import { TimeSlot } from '@/components/nabdi/time-slot'
import { useAllowed } from '@/components/portal/bookings/requests/gated-button'
import { hijriDay } from '@/components/portal/bookings/requests/format'
import { LeaveStatusBadge, LeaveTypeBadge } from '../shared/leave-badges'
import { ScheduleTop } from '../states/schedule-top'
import { AddLeaveDialog } from '../leave/add-leave-dialog'
import { ReviewLeaveDialog } from '../leave/review-leave-dialog'
import { DeclineLeaveDialog } from '../leave/decline-leave-dialog'
import { staffSex, useLeaveFormat } from '../leave/leave-format'

const branchShort = (b, locale) =>
  pick(b?.short ?? b?.name, locale)
    .replace(/^فرع\s+/, '')
    .replace(/\s+branch$/i, '')

function Title({ children, id }) {
  return (
    <h2 id={id} className="type-title text-foreground">
      {children}
    </h2>
  )
}

function Row({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="type-body-sm text-muted-foreground">{label}</span>
      <span className="text-end type-label-sm text-foreground">{value}</span>
    </div>
  )
}

function Stats({ d, sex }) {
  const t = useTranslations('schedule.detail.stats')
  const f = useLeaveFormat()
  const s = d.stats
  const n = s.workingDays
  const busiest = s.busiestDay ? weekdayName(s.busiestDay, f.locale, 'long') : null
  const nl = s.nextLeave
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <StatCard label={t('hours')} icon="clock" value={String(s.hours)} caption={t('hoursSub', { n, m: String(n) })} />
      <StatCard label={t('booked')} icon="calendar-tick" value={String(s.booked)} caption={t('bookedSub', { m: String(s.capacity) })} />
      <StatCard label={t('fill')} icon="chart" value={`${s.fillPct}%`} caption={busiest ? t('fillSub', { day: busiest }) : t('fillNone')} />
      <StatCard label={t('nextLeave', { sex })} icon="calendar-1" value={nl ? f.hijriShort(nl.from) : '—'} caption={nl ? t('nextLeaveSub', { days: f.count('days', nl.days) }) : t('nextLeaveNone')} />
    </div>
  )
}

function Profile({ d }) {
  const t = useTranslations('schedule.detail.profile')
  const f = useLeaveFormat()
  const p = d.staff
  // Same department line as the Leave table (doctor → clinic specialty, D1; others → their team).
  const role = f.dept(p)
  const branches = d.branches
    .map((b) => {
      const name = branchShort(b, f.locale)
      const others = b.id !== d.branchId && b.days?.length && b.days.length < 7
      return others ? t('branchDays', { name, days: b.days.map((w) => weekdayName(addDays(d.week.weekStart, w), f.locale, 'long')).join('، ') }) : name
    })
    .join(' · ')
  const channels = ['nabdi', 'online', 'walkin'].filter((k) => d.channels[k]).map((k) => t(`channel.${k}`))
  return (
    <Card className="gap-4 md:p-6">
      <div className="flex items-center gap-3">
        <Avatar initials={f.initials(p)} />
        <div className="flex min-w-0 flex-col">
          <span className="truncate type-label text-foreground">{f.name(p)}</span>
          <span className="truncate type-caption text-muted-foreground">{role}</span>
        </div>
      </div>
      <div className="flex flex-col gap-4">
        {p.clinic ? <Row label={t('clinic')} value={pick(p.clinic.name, f.locale)} /> : null}
        <Row label={t('branches')} value={branches} />
        {d.isDoctor ? <Row label={t('slot')} value={t('slotValue', { n: d.slotMin, m: String(d.slotMin) })} /> : null}
        {d.isDoctor ? <Row label={t('channels')} value={channels.length ? channels.join(' · ') : t('channelsNone')} /> : null}
      </div>
    </Card>
  )
}

function LeaveCard({ d }) {
  const t = useTranslations('schedule.detail.leave')
  const f = useLeaveFormat()
  return (
    <Card className="gap-3 md:p-6">
      <Title>{t('title')}</Title>
      {d.leaves.length === 0 ? <p className="type-body-sm text-muted-foreground">{t('empty')}</p> : null}
      {d.leaves.map((l) => (
        <div key={l.id} className="flex items-center justify-between gap-3 rounded-lg bg-muted px-3 py-2.5">
          <div className="flex min-w-0 flex-col">
            <span className="type-label-sm text-foreground">
              <LeaveTypeText type={l.type} />
            </span>
            <span className="type-caption text-muted-foreground">{f.period(l.from, l.to)}</span>
          </div>
          <LeaveStatusBadge status={l.displayStatus} />
        </div>
      ))}
      {d.movedNote?.cover ? (
        <Alert variant="info">
          <AlertDescription>{t('moved', { count: f.count('moved', d.movedNote.count), name: f.name(d.movedNote.cover) })}</AlertDescription>
        </Alert>
      ) : null}
    </Card>
  )
}

function LeaveTypeText({ type }) {
  const t = useTranslations('schedule.leaveType')
  return t(type)
}

function Weekly({ d, sex }) {
  const t = useTranslations('schedule.detail.weekly')
  const tc = useTranslations('schedule.cell')
  const f = useLeaveFormat()
  const rows = d.week.rows
  const last = rows[rows.length - 1]?.date
  return (
    <Card className="gap-0 overflow-hidden p-0 md:p-0">
      <div className="flex items-center justify-between gap-4 px-6 py-5">
        <Title>{t('title', { sex })}</Title>
        <span className="type-caption text-muted-foreground">{f.period(d.week.weekStart, last)}</span>
      </div>
      <ul>
        {rows.map((r) => {
          const day = weekdayName(r.date, f.locale, 'long')
          const mine = r.shifts
          let text
          let muted = false
          let leave = null
          if (r.leave) {
            leave = r.leave
            text = tc('leave')
          } else if (!r.open) {
            text = r.reason === 'holiday' ? t('holiday') : t('closed')
            muted = true
          } else if (!mine.length) {
            text = t('off')
            muted = true
          } else {
            text = mine
              .map((x) => {
                const h = t('hours', { from: f.clock(x.from), to: f.clock(x.to) })
                return x.branchId !== d.branchId ? `${h} (${branchShort(d.branches.find((b) => b.id === x.branchId), f.locale)})` : h
              })
              .join(' · ')
          }
          const badge = !muted && !leave && d.isDoctor ? f.count('bookings', r.bookings) : null
          const body = (
            <>
              <span className="w-[90px] shrink-0 type-label-sm">{day}</span>
              <span className="min-w-0 flex-1 type-body-sm">{text}</span>
              {leave ? <LeaveTypeBadge type={leave.type} /> : badge ? <Badge variant="secondary" tone="soft">{badge}</Badge> : <span aria-hidden="true">—</span>}
            </>
          )
          const cls = 'flex min-h-12 items-center gap-4 border-t border-border px-6 py-3'
          return (
            <li key={r.date} data-day={r.date}>
              {muted || leave || !d.isDoctor ? (
                <div className={`${cls} ${muted ? 'bg-muted text-muted-foreground' : 'text-foreground'}`}>{body}</div>
              ) : (
                <Link
                  href={`/bookings/calendar?view=day&date=${r.date}&doctor=${d.staff.id}`}
                  aria-label={t('rowAria', { day: `${day} ${f.hijriShort(r.date)}` })}
                  className={`${cls} text-foreground outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/50`}
                >
                  {body}
                </Link>
              )}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

function Today({ d, sex }) {
  const t = useTranslations('schedule.detail.today')
  const f = useLeaveFormat()
  const router = useRouter()
  const td = d.today
  const dayHref = `/bookings/calendar?view=day&date=${td.date}&doctor=${d.staff.id}`
  const until = f.clock(td.until)
  return (
    <Card className="gap-4 md:p-6">
      <div className="flex items-center justify-between gap-4">
        <Title>{t('title', { day: hijriDay(td.date, f.locale) })}</Title>
        <Button variant="outline" size="sm" asChild>
          <Link href={dayHref}>{t('open', { sex })}</Link>
        </Button>
      </div>
      {td.closed ? (
        <p className="type-body-sm text-muted-foreground">{t(`closed.${td.reason ?? 'no-shift'}`)}</p>
      ) : td.slots.length === 0 ? (
        <p className="type-body-sm text-muted-foreground">{t('none', { time: until })}</p>
      ) : (
        <>
          <div role="radiogroup" aria-label={t('slotsLabel')} className="grid grid-cols-4 gap-3 lg:grid-cols-6">
            {td.slots.map((x) => (
              <TimeSlot
                key={x.time}
                label={f.clock(x.time)}
                booked={x.state === 'booked'}
                strike={false}
                className="w-full"
                onSelect={() => router.push(`/bookings/new?doctor=${d.staff.id}&date=${td.date}`)}
              />
            ))}
          </div>
          <p className="type-caption text-muted-foreground">{t('legend', { booked: String(td.booked), open: String(td.open), time: until })}</p>
        </>
      )}
    </Card>
  )
}

/**
 * d = staffDetail(s, id); staff = staffOptionsFor(s) (Add leave Select); me / requestOnly from leavesFor-like session
 * facts; today = 'YYYY-MM-DD'.
 */
export function DoctorView({ d, staff, me, requestOnly, today }) {
  const t = useTranslations('schedule')
  const tc = useTranslations('common.errors')
  const f = useLeaveFormat()
  const canEdit = useAllowed('staff-schedules')
  const [addLeave, setAddLeave] = React.useState(false)
  const [reviewing, setReviewing] = React.useState(null)
  const [declining, setDeclining] = React.useState(null)
  const sex = staffSex(d.staff)
  // Request-only users may only ask for their own leave (WAVE3_MAP §5.4).
  const leaveOk = !requestOnly || me?.id === d.staff.id
  const actions = {
    secondary: { label: t('actions.addLeave'), icon: 'calendar-1', onClick: () => setAddLeave(true), disabledReason: leaveOk ? undefined : tc('forbidden') },
    // The Add / edit shift sheet lives on Staff schedules (builder A): open that week there.
    primary: { label: t('actions.editShifts'), icon: 'edit-2', href: `/schedule/staff?week=${d.week.weekStart}&staff=${d.staff.id}`, disabledReason: canEdit ? undefined : tc('forbidden') },
  }
  return (
    <>
      <ScheduleTop actions={actions} crumbLabel={f.name(d.staff)} />
      <Stats d={d} sex={sex} />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4 max-lg:contents">
          <div className="max-lg:order-2">
            <Weekly d={d} sex={sex} />
          </div>
          {d.isDoctor && d.today ? (
            <div className="max-lg:order-3">
              <Today d={d} sex={sex} />
            </div>
          ) : null}
        </div>
        <div className="flex min-w-0 flex-col gap-4 max-lg:contents">
          <div className="max-lg:order-1">
            <Profile d={d} />
          </div>
          <div className="max-lg:order-4">
            <LeaveCard d={d} />
          </div>
        </div>
      </div>
      <AddLeaveDialog open={addLeave} onOpenChange={setAddLeave} staff={staff} me={me} requestOnly={requestOnly} presetStaffId={d.staff.id} today={today} onReview={setReviewing} />
      <ReviewLeaveDialog leave={reviewing} onOpenChange={(o) => !o && setReviewing(null)} onDecline={setDeclining} />
      <DeclineLeaveDialog leave={declining} onOpenChange={(o) => !o && setDeclining(null)} />
    </>
  )
}
