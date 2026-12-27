'use client'

// Schedule › Leave & holidays (AR 2011:2300 · 768 2011:3149 · EN 2016:11872 / 2016:12852; WAVE3_MAP §2.4, §5.4).
// Top: tabs row (4 tabs, «الإجازات والعطل» active) + page actions «أضف عطلة» (Outline, calendar-1, admin only) ·
// «أضف إجازة» (Default, add, every role: request-only users ask for their own leave). Below 1024: the round «+».
// Body: 4 equal Stat Cards (waiting · leave this month · bookings affected · next holiday), the Leave requests card,
// then Public holidays. Every count comes from leavesFor() (request-only users see their own rows only).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { addDays, fromHijri, hijriMonthLength, toHijri } from '@/lib/dates'
import { pick } from '@/lib/format'
import { StatCard } from '@/components/nabdi/stat-card'
import { useAllowed } from '@/components/portal/bookings/requests/gated-button'
import { ScheduleTop } from '../states/schedule-top'
import { AddHolidayDialog } from './add-holiday-dialog'
import { AddLeaveDialog } from './add-leave-dialog'
import { DeclineLeaveDialog } from './decline-leave-dialog'
import { Holidays } from './holidays'
import { LeaveTable } from './leave-table'
import { ReviewLeaveDialog } from './review-leave-dialog'
import { useLeaveFormat } from './leave-format'

function monthOf(today) {
  const h = toHijri(today)
  const from = fromHijri(h.year, h.month, 1)
  return { from, to: addDays(from, hijriMonthLength(h.year, h.month) - 1) }
}

function Stats({ data, today }) {
  const t = useTranslations('schedule.leave.stats')
  const f = useLeaveFormat()
  const { stats, rows } = data
  // «3 أطباء وممرضة»: the others are nurses when every non-doctor on leave this month is a field practitioner.
  const month = monthOf(today)
  const others = rows.filter((r) => r.status !== 'declined' && r.from <= month.to && (r.to ?? r.from) >= month.from && r.staff?.role !== 'doctor')
  const othersKey = others.length && others.every((r) => r.staff?.role === 'field') ? 'nurses' : 'staff'
  const parts = [stats.monthDoctors > 0 && f.count('doctors', stats.monthDoctors), stats.monthOthers > 0 && f.count(othersKey, stats.monthOthers)].filter(Boolean)
  const monthSub = parts.length === 2 ? t('monthSub', { a: parts[0], b: parts[1] }) : parts[0] ?? t('monthNone')
  const nh = stats.nextHoliday
  return (
    <div data-tour="leave-stats" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard label={t('waiting')} icon="timer-1" value={String(stats.waiting)} caption={stats.replyBefore ? t('waitingSub', { date: f.hijriShort(stats.replyBefore) }) : t('waitingNone')} />
      <StatCard label={t('month')} icon="calendar-2" value={String(stats.monthCount)} caption={monthSub} />
      <StatCard label={t('affected')} icon="calendar-tick" value={String(stats.affected)} caption={t('affectedSub')} />
      <StatCard label={t('nextHoliday')} icon="calendar-1" value={nh ? f.hijriShort(nh.from) : '—'} caption={nh ? pick(nh.name, f.locale) : t('nextHolidayNone')} />
    </div>
  )
}

/**
 * data = leavesFor(s, { status: 'all' }); staff = staffOptionsFor(s); branches = [{ id, name }]; today = 'YYYY-MM-DD'.
 */
export function LeaveView({ data, staff, branches, today }) {
  const t = useTranslations('schedule')
  const tc = useTranslations('common.errors')
  const canHoliday = useAllowed('leave-holidays')
  const [status, setStatus] = React.useState('all')
  const [reviewing, setReviewing] = React.useState(null)
  const [declining, setDeclining] = React.useState(null)
  const [addLeave, setAddLeave] = React.useState(false)
  const [holiday, setHoliday] = React.useState(null) // null | { edit: row|null }

  const rows = status === 'all' ? data.rows : data.rows.filter((r) => r.displayStatus === status)
  const actions = {
    secondary: { label: t('actions.addHoliday'), icon: 'calendar-1', onClick: () => setHoliday({ edit: null }), disabledReason: canHoliday ? undefined : tc('forbidden') },
    primary: { label: t('actions.addLeave'), icon: 'add', onClick: () => setAddLeave(true) },
  }

  return (
    <>
      <ScheduleTop actions={actions} />
      <Stats data={data} today={today} />
      <LeaveTable rows={rows} status={status} onStatus={setStatus} onApprove={setReviewing} onDecline={setDeclining} filteredEmpty={status !== 'all' && data.rows.length > 0} />
      <Holidays holidays={data.holidays} branches={branches} today={today} onAdd={() => setHoliday({ edit: null })} onEdit={(h) => setHoliday({ edit: h })} />

      <ReviewLeaveDialog leave={reviewing} onOpenChange={(o) => !o && setReviewing(null)} onDecline={setDeclining} />
      <DeclineLeaveDialog leave={declining} onOpenChange={(o) => !o && setDeclining(null)} />
      <AddLeaveDialog open={addLeave} onOpenChange={setAddLeave} staff={staff} me={data.me} requestOnly={data.requestOnly} today={today} onReview={setReviewing} />
      <AddHolidayDialog open={Boolean(holiday)} onOpenChange={(o) => !o && setHoliday(null)} branches={branches} today={today} holiday={holiday?.edit ?? null} />
    </>
  )
}
