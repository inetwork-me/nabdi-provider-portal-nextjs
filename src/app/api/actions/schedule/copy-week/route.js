import { actionRoute } from '@/lib/server/actions'
import { check } from '@/lib/server/booking-actions'
import { branchOf, isDate, nextId, clashesOf } from '@/lib/server/schedule-actions'
import { readScheduleSets, ctxFor } from '@/lib/server/schedule'
import { updateCollection } from '@/lib/server/store'
import { branchDay, leaveOn } from '@/lib/domain/availability'
import { weekStart as sundayOf } from '@/lib/domain/settlement'
import { addDays } from '@/lib/dates'

/**
 * POST { branchId?, weekStart (any date of the target week; Sunday used) } → copy last week's shifts of the branch
 * onto this week (Copy last week 3.8, flow staff-schedules). A staff-day that already has a shift here stays as it is;
 * staff on approved leave that day and closed days (Friday, holidays) are skipped.
 * → { added: n, shifts: [new rows], conflicts: [{ shiftId, date, other }] } (toast T8 «<n> دوام انضاف»).
 */
export const POST = actionRoute('staff-schedules', async ({ body, s, now, user }) => {
  const branchId = branchOf(s, body.branchId)
  check(isDate(body.weekStart))
  const start = sundayOf(body.weekStart)
  const sets = await readScheduleSets()
  const ctx = ctxFor(sets, branchId)
  const prev = sets.shifts.filter((x) => x.branchId === branchId && x.date >= addDays(start, -7) && x.date <= addDays(start, -1))
  const taken = new Set(sets.shifts.filter((x) => x.branchId === branchId && x.date >= start && x.date <= addDays(start, 6)).map((x) => `${x.staffId}|${x.date}`))
  let n = Number((await nextId('shifts', 'SF', 4)).slice(3))
  const added = []
  for (const x of prev.sort((a, b) => a.date.localeCompare(b.date) || a.from.localeCompare(b.from))) {
    const date = addDays(x.date, 7)
    if (taken.has(`${x.staffId}|${date}`) || !branchDay(ctx, date).open || leaveOn(sets.leaves, x.staffId, date)) continue
    added.push({ id: `SF-${String(n++).padStart(4, '0')}`, branchId, staffId: x.staffId, date, kind: x.kind, from: x.from, to: x.to, room: x.room ?? null, repeatId: null, copiedFrom: x.id, createdBy: user.id, createdAt: now })
  }
  // A staff member with two shifts the same day last week gets both (they were one staff-day there too).
  if (added.length) await updateCollection('shifts', (rows) => [...rows, ...added])
  const conflicts = added.flatMap((d) => clashesOf(d, sets.shifts).map((o) => ({ shiftId: d.id, date: d.date, other: o })))
  return { added: added.length, shifts: added, conflicts }
}, { module: 'schedule' })
