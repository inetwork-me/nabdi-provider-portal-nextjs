import { bookingRoute, check, findScoped, patchRow, clientRow } from '@/lib/server/booking-actions'
import { activity, disputeUntil, noShowAllowed } from '@/lib/domain/bookings'
import { confirmBookingPayment } from '@/lib/server/money'

/**
 * POST { id } → mark a no-show (flow no-show; alert 31:11224). Only 15 min after the slot for a patient not checked
 * in (409 tooEarly). The patient is notified and can dispute within 48 h (disputeUntil). Wave 5 (D1): a prepaid online
 * row is kept by the provider and becomes due in this week (confirmedAt = noShowAt). → { booking }
 */
export const POST = bookingRoute('no-show', async ({ body, now, branchIds, user }) => {
  const b = await findScoped('bookings', body.id, branchIds)
  check(['confirmed', 'rescheduled'].includes(b.status) && !b.checkedInAt, 'wrongStatus')
  check(noShowAllowed(b, now), 'tooEarly')
  const booking = await patchRow('bookings', b.id, (x) => ({
    ...x, status: 'no-show', noShowAt: now, disputeUntil: disputeUntil(now), activity: [...x.activity, activity('no-show', now, user.id)],
  }))
  await confirmBookingPayment(b.id, now)
  return { booking: clientRow(booking) }
})
