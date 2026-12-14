import { bookingRoute, check, findScoped, patchRow, clientRow } from '@/lib/server/booking-actions'
import { activity, disputeUntil, noShowAllowed } from '@/lib/domain/bookings'

/**
 * POST { id } → mark a no-show (flow no-show; alert 31:11224). Only 15 min after the slot for a patient not checked
 * in (409 tooEarly). The patient is notified and can dispute within 48 h (disputeUntil). → { booking }
 */
export const POST = bookingRoute('no-show', async ({ body, now, branchIds, user }) => {
  const b = await findScoped('bookings', body.id, branchIds)
  check(['confirmed', 'rescheduled'].includes(b.status) && !b.checkedInAt, 'wrongStatus')
  check(noShowAllowed(b, now), 'tooEarly')
  const booking = await patchRow('bookings', b.id, (x) => ({
    ...x, status: 'no-show', noShowAt: now, disputeUntil: disputeUntil(now), activity: [...x.activity, activity('no-show', now, user.id)],
  }))
  return { booking: clientRow(booking) }
})
