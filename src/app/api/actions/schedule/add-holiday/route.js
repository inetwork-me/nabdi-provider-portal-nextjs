import { actionRoute } from '@/lib/server/actions'
import { insertRow } from '@/lib/server/booking-actions'
import { nextId, askToPick, holidayFields, holidayHits } from '@/lib/server/schedule-actions'
import { bookingRows } from '@/lib/server/schedule'

/**
 * POST { name: string|{ar,en} (1–60), from, to (ISO dates), branchIds: 'all'|[ids of the session's branches],
 *        mode: 'closed'|'short', shortHours?: { from, to } (required for short), erOpen?: boolean }
 * → add a holiday (Add holiday 3.4, flow leave-holidays, admin). The slot engine closes those days at once
 * (`reason: 'holiday'`; short → only the short hours are offered). Affected bookings (closed: all on those days;
 * short: those outside the short hours; not started yet) keep their slot and get the 'pick-new-time' notice (patients
 * told, mock). Review S4: 'all' is stored as 'all' only for an all-branch admin; a branch-scoped admin's 'all'
 * resolves to their own branches.
 * → { holiday, told: [{ id, channels }] } (toast T6 «<name> · من <d> إلى <d> <month>»).
 */
export const POST = actionRoute('leave-holidays', async ({ body, s, now, user }) => {
  const f = holidayFields(body, s)
  const holiday = await insertRow('holidays', { id: await nextId('holidays', 'HD'), ...f, createdBy: user.id, createdAt: now })
  const hit = holidayHits(await bookingRows(), holiday, { now })
  const told = await askToPick(hit.map((r) => r.id), { now, by: user.id, reason: 'holiday', ref: holiday.id })
  return { holiday, told }
}, { module: 'schedule' })

