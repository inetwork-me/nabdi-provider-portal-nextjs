import { bookingRoute, check, findScoped, patchRow, clientRow } from '@/lib/server/booking-actions'
import { activity } from '@/lib/domain/bookings'
import { refundBookingPayment } from '@/lib/server/money'

/**
 * POST { id } → cancel a booking (flow reschedule-cancel; Cancel alert 31:10986). The slot frees up.
 * Wave 5 (map §7.4): cancelled by the provider → a prepaid online row is refunded in full at once (auto, RF + credit note).
 * → { booking, refund | null }
 */
export const POST = bookingRoute('reschedule-cancel', async ({ body, now, branchIds, user }) => {
  const b = await findScoped('bookings', body.id, branchIds)
  check(['confirmed', 'rescheduled'].includes(b.status) && !b.checkedInAt, 'wrongStatus')
  const booking = await patchRow('bookings', b.id, (x) => ({
    ...x, status: 'cancelled', cancelledAt: now, activity: [...x.activity, activity('cancelled', now, user.id)],
  }))
  const r = await refundBookingPayment(b.id, { now })
  return { booking: clientRow(booking), refund: r?.refund ?? null }
})
