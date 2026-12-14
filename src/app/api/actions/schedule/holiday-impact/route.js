import { actionRoute } from '@/lib/server/actions'
import { check } from '@/lib/server/booking-actions'
import { isDate } from '@/lib/server/schedule-actions'
import { holidayImpact } from '@/lib/server/schedule'

/** POST { from, to?, branchIds: 'all'|[ids] } → { count } bookings on those days (Add holiday info Alert). Read only. */
export const POST = actionRoute('leave-holidays', async ({ body, s }) => {
  check(isDate(body.from) && (body.to == null || isDate(body.to)))
  return holidayImpact(s, { from: body.from, to: body.to, branchIds: body.branchIds ?? 'all' })
}, { module: 'schedule', lock: false })
