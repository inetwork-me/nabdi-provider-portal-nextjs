'use client'

// Schedule › Staff schedules (AR 2007:1075 · 768 2007:1868 · EN 2016:8579 · 768 2016:9507; map §2.2, §5.2).
// Toolbar: Prev · «من 4 إلى 10 رجب 1448» · Next · «هالأسبوع» (Outline sm) · Branch Select w180 — legend at the end
// (own row below 1024). Conflict Alert (warning, whole alert opens Resolve conflict). StaffWeekGrid (Wave 0) from
// staffWeekFor cells: morning / evening chips → edit sheet, «راحة» → Add shift prefilled, leave → Leave & holidays,
// conflict → Resolve conflict; staff names → /schedule/staff/[id]. Footer computed («6 من الطاقم · … ساعة هالأسبوع ·
// إجازة وحدة · تعارض واحد»). A week with no shifts shows the Empty card (2013:5964) with «انسخ الأسبوع اللي قبل».
// Page actions: «انسخ الأسبوع اللي قبل» (Copy week alert) + «أضف دوام» (sheet). Doctors and other roles: read-only.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { addDays, hijriMonthName, toHijri } from '@/lib/dates'
import { Link, useRouter } from '@/i18n/navigation'
import { usePageContext } from '@/components/portal/pages/page-context'
import { allowed } from '@/components/portal/pages/route-top'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { ShiftLegend } from '@/components/portal/shift-chip'
import { StaffWeekGrid } from '@/components/portal/staff-week-grid'
import { GatedButton } from '@/components/portal/bookings/requests/gated-button'
import { Icon } from '@/components/icons'
import { ScheduleTop } from '../hours/schedule-top'
import { BranchSelect } from '../hours/branch-select'
import { branchBare, branchShort, chipTime, count, hijriDayLabel } from '../hours/format'
import { ShiftSheet } from './shift-sheet'
import { ResolveConflictDialog } from './resolve-conflict-dialog'
import { CopyWeekDialog } from './copy-week-dialog'

/** «من 4 إلى 10 رجب 1448» / "4–10 Rajab 1448" (months named once when the week stays in one month). */
function useWeekLabel(weekStart, locale, t) {
  const a = toHijri(weekStart)
  const b = toHijri(addDays(weekStart, 6))
  const name = (h) => hijriMonthName(h.month, locale)
  const from = a.month === b.month ? String(a.day) : `${a.day} ${name(a)}${a.year !== b.year ? ` ${a.year}` : ''}`
  return t('weekLabel', { from, to: `${b.day} ${name(b)} ${b.year}` })
}

/** data = staffWeekFor; staffOptions = staffOptionsFor; branches = session branches [{ id, name, short }]. */
export function StaffWeekView({ data, staffOptions, branches }) {
  const locale = useLocale()
  const t = useTranslations('schedule.staff')
  const tb = useTranslations('schedule')
  const router = useRouter()
  const { role } = usePageContext()
  const canEdit = data.canEdit && allowed(role, { flow: 'staff-schedules' })
  const canResolve = data.canResolve && allowed(role, { flow: 'schedule-conflict' })
  const branch = branches.find((b) => b.id === data.branchId)
  const [draft, setDraft] = React.useState(null)
  const [conflict, setConflict] = React.useState(null)
  const [copyOpen, setCopyOpen] = React.useState(false)
  const weekLabel = useWeekLabel(data.weekStart, locale, t)
  const href = (week) => `/schedule/staff?week=${week}&branch=${data.branchId}`

  const range = (from, to) => t('range', { from: chipTime(from, locale), to: chipTime(to, locale) })
  const roleOf = (p) => (p.role === 'doctor' ? pick(p.specialty, locale) || t('roles.doctor') : t(`roles.${p.role}`))
  const firstOpenDay = () => data.days.find((d) => d.open && d.date >= data.today)?.date ?? data.days.find((d) => d.open)?.date ?? data.weekStart

  const conflictFor = (staffId, date) => data.conflicts.find((c) => c.staff.id === staffId && c.date === date) ?? null
  const staff = data.staff.map((p) => {
    const shifts = {}
    for (const [date, c] of Object.entries(p.shifts)) {
      if (c.kind === 'morning' || c.kind === 'evening') shifts[date] = { ...c, detail: range(c.from, c.to), clickable: canEdit }
      else if (c.kind === 'leave')
        shifts[date] = { ...c, label: tb(`leaveType.${c.leaveType}`), detail: c.fromTime ? t('fromTime', { time: chipTime(c.fromTime, locale) }) : t('fullDay') }
      else if (c.kind === 'conflict') {
        const ob = branches.find((b) => b.id === c.other?.branchId)
        shifts[date] = { ...c, detail: t('conflictChip', { branch: branchShort(ob, locale), bare: branchBare(ob, locale) }), clickable: canResolve || canEdit }
      } else if (c.kind === 'off') shifts[date] = { ...c, clickable: canEdit }
    }
    return { id: p.id, name: pick(p.name, locale), initials: pick(p.initials, locale), role: roleOf(p), shifts, person: p }
  })

  const onShiftClick = (s, date, cell) => {
    if (cell.kind === 'leave') return router.push('/schedule/leave')
    if (cell.kind === 'off') return setDraft({ mode: 'add', staffId: s.id, date })
    if (cell.kind === 'conflict' && canResolve) {
      const c = conflictFor(s.id, date)
      if (c) return setConflict(c)
    }
    setDraft({ mode: 'edit', shiftId: cell.shiftId, staffId: s.id, date, kind: cell.shiftKind, from: cell.from, to: cell.to })
  }

  const f = data.footer
  const footer = [
    t('footer.staff', count(f.staff)),
    t('footer.hours', count(f.hours)),
    t('footer.leaves', count(f.leaves)),
    t('footer.conflicts', count(f.conflicts)),
  ].join(' · ')

  const first = data.conflicts[0]
  const alertText = first
    ? t('conflictAlert', {
        name: pick(first.staff.name, locale),
        branch: branchShort(branches.find((b) => b.id === first.otherBranch.id) ?? first.otherBranch, locale),
        day: hijriDayLabel(first.date, locale),
      })
    : null
  const alert = first && (
    // Figma 2007:1075 / 2016:8579 draw the warning TRIANGLE. In iconsax-reactjs that glyph is `danger` (the Alert
    // warning default); iconsax `warning-2` is the rounded hexagon the review read as a circle.
    <Alert variant="warning" icon="danger">
      <AlertTitle>
        {alertText}
        {data.conflicts.length > 1 && ` ${t('conflictMore', count(data.conflicts.length - 1))}`}
      </AlertTitle>
    </Alert>
  )

  const navBtn = (week, label, icon, tour) => (
    <SimpleTooltip label={label}>
      <Button variant="outline" size="icon-sm" asChild>
        <Link href={href(week)} aria-label={label} data-tour={tour}>
          <Icon name={icon} size={16} />
        </Link>
      </Button>
    </SimpleTooltip>
  )

  return (
    <>
      <ScheduleTop
        overrides={{
          secondary: { onClick: () => setCopyOpen(true) },
          primary: { onClick: () => setDraft({ mode: 'add', date: firstOpenDay() }) },
        }}
      />
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div data-tour="staff-toolbar" className="flex flex-wrap items-center gap-2">
          {navBtn(data.prevWeek, t('prevWeek'), 'arrow-left-2', 'week-prev')}
          <h2 className="px-1 type-label text-foreground" aria-live="polite">
            {weekLabel}
          </h2>
          {navBtn(data.nextWeek, t('nextWeek'), 'arrow-right-2', 'week-next')}
          <Button variant="outline" size="sm" asChild>
            <Link href={href(data.today)} data-tour="week-today" aria-current={data.weekStart <= data.today && data.today <= addDays(data.weekStart, 6) ? 'date' : undefined}>
              {t('thisWeek')}
            </Link>
          </Button>
          <BranchSelect branches={branches} value={data.branchId} className="ms-1 w-[180px]" />
        </div>
        <ShiftLegend />
      </div>

      {first && (
        <div data-tour="staff-conflict">
          {canResolve ? (
            <button type="button" onClick={() => setConflict(first)} className="block w-full rounded-xl text-start outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
              {alert}
            </button>
          ) : (
            alert
          )}
        </div>
      )}

      {data.empty ? (
        <Card data-tour="staff-grid" className="items-center px-6 py-16 md:py-16">
          <Empty
            icon="calendar-2"
            title={tb('empty.title')}
            description={tb('empty.body')}
            action={
              <GatedButton flow="staff-schedules" onClick={() => setCopyOpen(true)}>
                {tb('empty.action')}
              </GatedButton>
            }
          />
        </Card>
      ) : (
        <div data-tour="staff-grid" className="min-w-0">
          <StaffWeekGrid
            weekStart={data.weekStart}
            today={data.today}
            days={data.days}
            staff={staff}
            label={t('gridLabel')}
            footer={footer}
            staffHref={(s) => `/schedule/staff/${s.id}`}
            onShiftClick={onShiftClick}
          />
        </div>
      )}

      <ShiftSheet
        draft={draft}
        onOpenChange={(o) => !o && setDraft(null)}
        staffOptions={staffOptions}
        branch={branch}
        branches={branches}
        today={data.today}
        onConflict={canResolve ? setConflict : undefined}
      />
      <ResolveConflictDialog conflict={conflict} onOpenChange={(o) => !o && setConflict(null)} branch={branch} />
      <CopyWeekDialog open={copyOpen} onOpenChange={setCopyOpen} weekStart={data.weekStart} branchId={data.branchId} />
    </>
  )
}
