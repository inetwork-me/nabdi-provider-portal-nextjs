import { bookingRoute, findScoped } from '@/lib/server/booking-actions'
import { offerBookingTimes, offerBookingCheck } from '@/lib/server/time-offer-actions'

/**
 * POST { id, times: [{ startsAt }] (1–3), note?, reason?, reasonNote?, refundDestination? } (flow offer-time-booking,
 * v1.3 Suggest «أرسل الاقتراح», A 114:28532): status → awaiting-patient with a time offer; the original slot and the
 * suggested ones are held until the deadline (min(24 h, 2 h before)); the times go out on the patient's channels.
 * 409 tooLate (< 2 h to the booking) · 409 slotTaken { taken: [index] } (A 115:29024) · 422 destinationRequired.
 * POST { id, check: true } → { money, block, deadline, channels, minutesToStart } for the dialog (no write).
 * → { booking, channels, toast: 'sent', deadline }
 */
export const POST = bookingRoute('offer-time-booking', async ({ body, s, now, branchIds, user }) => {
  const b = await findScoped('bookings', body.id, branchIds)
  if (body.check) return offerBookingCheck(s, b, { now })
  return offerBookingTimes(b, body, { now, user })
})
