import { readCollection } from '@/lib/server/store'
import { bookingRoute, check, findScoped, patchRow, clientRow, isCode6 } from '@/lib/server/booking-actions'
import { activity, dayOf } from '@/lib/domain/bookings'

/**
 * POST { code, id? } → check a patient in with their 6-digit booking code (flow check-in; Check-in dialog 31:11085).
 * With `id` (a card / the detail page) the code must be that booking's; without it the code finds today's booking
 * in the branch. The booking moves to 'waiting' (checkedInAt). 422 wrongCode · 409 notToday / wrongStatus.
 * → { booking }
 */
export const POST = bookingRoute('check-in', async ({ body, now, branchIds, user }) => {
  check(isCode6(body.code))
  let b
  if (body.id) {
    b = await findScoped('bookings', body.id, branchIds)
    check(b.checkInCode === body.code, 'wrongCode')
  } else {
    const rows = await readCollection('bookings')
    b = rows.find((r) => branchIds.includes(r.branchId) && r.checkInCode === body.code && ['confirmed', 'rescheduled'].includes(r.status) && dayOf(r.startsAt) === dayOf(now))
    check(b, 'wrongCode')
  }
  check(['confirmed', 'rescheduled'].includes(b.status) && !b.checkedInAt, 'wrongStatus')
  check(dayOf(b.startsAt) === dayOf(now), 'notToday')
  const booking = await patchRow('bookings', b.id, (x) => ({
    ...x, status: 'waiting', checkedInAt: now, activity: [...x.activity, activity('checked-in', now, user.id)],
  }))
  return { booking: clientRow(booking) }
})
