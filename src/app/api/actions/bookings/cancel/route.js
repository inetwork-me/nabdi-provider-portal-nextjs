import { bookingRoute, check, findScoped, patchRow, clientRow } from '@/lib/server/booking-actions'
import { activity } from '@/lib/domain/bookings'

/** POST { id } → cancel a booking (flow reschedule-cancel; Cancel alert 31:10986). The slot frees up. → { booking } */
export const POST = bookingRoute('reschedule-cancel', async ({ body, now, branchIds, user }) => {
  const b = await findScoped('bookings', body.id, branchIds)
  check(['confirmed', 'rescheduled'].includes(b.status) && !b.checkedInAt, 'wrongStatus')
  const booking = await patchRow('bookings', b.id, (x) => ({
    ...x, status: 'cancelled', cancelledAt: now, activity: [...x.activity, activity('cancelled', now, user.id)],
  }))
  return { booking: clientRow(booking) }
})
