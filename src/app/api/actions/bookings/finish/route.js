import { bookingRoute, check, findScoped, patchRow, clientRow } from '@/lib/server/booking-actions'
import { activity } from '@/lib/domain/bookings'

/** POST { id } → «خلصت الجلسة»: in-session → done (flow check-in); the visit goes to billing (Finance, Wave 5). → { booking } */
export const POST = bookingRoute('check-in', async ({ body, now, branchIds, user }) => {
  const b = await findScoped('bookings', body.id, branchIds)
  check(b.status === 'in-session', 'wrongStatus')
  const booking = await patchRow('bookings', b.id, (x) => ({
    ...x, status: 'done', finishedAt: now, activity: [...x.activity, activity('finished', now, user.id)],
  }))
  return { booking: clientRow(booking) }
})
