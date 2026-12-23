import { bookingRoute, check, findScoped } from '@/lib/server/booking-actions'
import { cancelBookingWith } from '@/lib/server/time-offer-actions'
import { BOOKING_REASONS, DESTINATIONS } from '@/lib/domain/time-offer'
import { shortText } from '@/lib/server/booking-actions'

/**
 * POST { id, reason?, note?, refundDestination? } → cancel a booking. v1.3 (Cancel with options, A 114:28710 …):
 * reason (BOOKING_REASONS) + optional note go to the patient with the cancel message; a prepaid online booking is
 * refunded in full to `refundDestination` ('wallet' right away · 'original' 5 to 14 working days / Tamara cancelled).
 * Without a destination (older callers) the refund stays the automatic one of Wave 5. «ألغِ الحين» on a booking
 * waiting for the patient (awaiting-patient) closes its offer and releases the holds.
 * → { booking, refund | null, money, channels, toast: 'cancelled.wallet' | 'cancelled.card' | 'cancelled.none' }
 */
export const POST = bookingRoute('reschedule-cancel', async ({ body, now, branchIds, user }) => {
  check(body.reason == null || BOOKING_REASONS.includes(body.reason))
  check(body.refundDestination == null || DESTINATIONS.includes(body.refundDestination))
  check(shortText(body.note, 300))
  const b = await findScoped('bookings', body.id, branchIds)
  check((['confirmed', 'rescheduled'].includes(b.status) || b.status === 'awaiting-patient') && !b.checkedInAt, 'wrongStatus')
  return cancelBookingWith(b, { now, by: user.id, reason: body.reason ?? null, note: body.note ?? null, destination: body.refundDestination ?? null })
})
