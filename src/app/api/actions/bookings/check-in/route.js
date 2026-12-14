import { readCollection } from '@/lib/server/store'
import { assertNotLocked, bookingRoute, check, checkCode, findScoped, patchRow, clientRow, isCode6 } from '@/lib/server/booking-actions'
import { activity, dayOf } from '@/lib/domain/bookings'
import { confirmBookingPayment, confirmCaseSession } from '@/lib/server/money'

/**
 * POST { code, id? } → check a patient in with their 6-digit booking code (flow check-in; Check-in dialog 31:11085).
 * With `id` (a card / the detail page) the code must be that booking's; without it the code finds today's booking
 * in the branch. The booking moves to 'waiting' (checkedInAt). 422 wrongCode · 409 notToday / wrongStatus.
 * Wave 5 (D1): the booking's prepaid online row becomes due in this week's settlement (confirmedAt = check-in); a case
 * session booking (booking.caseId, or the patient's paid case for this service) confirms that held case line instead.
 * → { booking }
 * Review S2: wrong codes are throttled per user (5 wrong in 10 min → 429 tooManyAttempts for 10 min).
 */
export const POST = bookingRoute('check-in', async ({ body, now, branchIds, user }) => {
  check(isCode6(body.code))
  await assertNotLocked('check-in', user?.id)
  let b
  if (body.id) {
    b = await findScoped('bookings', body.id, branchIds)
    await checkCode(b.checkInCode === body.code, 'check-in', user?.id)
  } else {
    const rows = await readCollection('bookings')
    b = rows.find((r) => branchIds.includes(r.branchId) && r.checkInCode === body.code && ['confirmed', 'rescheduled'].includes(r.status) && dayOf(r.startsAt) === dayOf(now))
    await checkCode(Boolean(b), 'check-in', user?.id)
  }
  check(['confirmed', 'rescheduled'].includes(b.status) && !b.checkedInAt, 'wrongStatus')
  check(dayOf(b.startsAt) === dayOf(now), 'notToday')
  const booking = await patchRow('bookings', b.id, (x) => ({
    ...x, status: 'waiting', checkedInAt: now, activity: [...x.activity, activity('checked-in', now, user.id)],
  }))
  // Review S1 / Q2: the booking's own prepaid row, else the case-plan session it is for, becomes due at check-in.
  if (!(await confirmBookingPayment(b.id, now))) await confirmCaseSession(b, now)
  return { booking: clientRow(booking) }
})
