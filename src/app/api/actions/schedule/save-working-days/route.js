import { actionRoute } from '@/lib/server/actions'
import { check, patchRow, insertRow } from '@/lib/server/booking-actions'
import { branchOf, validRange, isTime } from '@/lib/server/schedule-actions'
import { readCollection } from '@/lib/server/store'
import { CAPACITY_RANGE, toMin, weekSummary } from '@/lib/domain/availability'

/**
 * POST { branchId?, days: [7 × { weekday 0..6, open, from, to, breakAt: 'HH:MM'|null, capacityPerHour }] }
 * → rewrite the branch's working days (flow working-days, admin). Existing bookings are untouched (D6); the slot
 * engine reads the new values at once. Break = 30 min inside from–to. → { schedule, summary } (toast T1).
 * Errors: invalidBody · invalidTime (from ≥ to, break outside the day) · forbidden.
 */
export const POST = actionRoute('working-days', async ({ body, s, now, user }) => {
  const branchId = branchOf(s, body.branchId)
  check(Array.isArray(body.days) && body.days.length === 7)
  const days = [0, 1, 2, 3, 4, 5, 6].map((weekday) => {
    const d = body.days.find((x) => x?.weekday === weekday)
    check(d && typeof d.open === 'boolean')
    if (!d.open) return { weekday, open: false, from: null, to: null, breakAt: null, breakMin: 30, capacityPerHour: null }
    check(validRange(d.from, d.to), 'invalidTime')
    const cap = Number(d.capacityPerHour)
    check(Number.isInteger(cap) && cap >= CAPACITY_RANGE.min && cap <= CAPACITY_RANGE.max)
    const breakAt = d.breakAt ?? null
    if (breakAt !== null) check(isTime(breakAt) && toMin(breakAt) >= toMin(d.from) && toMin(breakAt) + 30 <= toMin(d.to), 'invalidTime')
    return { weekday, open: true, from: d.from, to: d.to, breakAt, breakMin: 30, capacityPerHour: cap }
  })
  const rows = await readCollection('schedules')
  const existing = rows.find((x) => x.branchId === branchId)
  const schedule = existing
    ? await patchRow('schedules', existing.id, (x) => ({ ...x, days, updatedAt: now, updatedBy: user.id }))
    : await insertRow('schedules', { id: `wd-${branchId}`, branchId, days, updatedAt: now, updatedBy: user.id })
  return { schedule, summary: weekSummary(schedule) }
}, { module: 'schedule' })
