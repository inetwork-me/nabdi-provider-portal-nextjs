import { actionRoute } from '@/lib/server/actions'
import { check } from '@/lib/server/booking-actions'
import { isDate, isTime } from '@/lib/server/schedule-actions'
import { leaveImpact } from '@/lib/server/schedule'

/**
 * POST { leaveId } | { staffId, from, to?, fromTime?, branchId? } → live affected-bookings check (Add leave Alert,
 * Review leave list). Read only, any access (request-only users may check their own leave only).
 * → { count, rows: [{ id, kind, status, startsAt, durationMin, service, patient: { id, name, initials } }], covers: [person] }
 */
export const POST = actionRoute('leave-holidays', async ({ body, s, user, access }) => {
  if (!body.leaveId) {
    check(typeof body.staffId === 'string' && isDate(body.from) && (body.to == null || isDate(body.to)) && (body.fromTime == null || isTime(body.fromTime)))
    check(access === 'full' || body.staffId === user.id, 'forbidden', 403)
  } else check(access === 'full', 'forbidden', 403)
  return leaveImpact(s, { staffId: body.staffId, from: body.from, to: body.to, fromTime: body.fromTime ?? null, leaveId: body.leaveId ?? null, branchId: body.branchId })
}, { module: 'schedule', need: 'any', lock: false })
