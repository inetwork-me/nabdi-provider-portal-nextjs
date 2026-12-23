import { bookingRoute, findScoped } from '@/lib/server/booking-actions'
import { withdrawBookingOffer } from '@/lib/server/time-offer-actions'

/** POST { id } (v1.3 «اسحب الاقتراح», alert A 114:29159): the booking is back at its time; holds released. */
export const POST = bookingRoute('offer-time-booking', async ({ body, now, branchIds, user }) => {
  const b = await findScoped('bookings', body.id, branchIds)
  return withdrawBookingOffer(b, { now, user })
})
