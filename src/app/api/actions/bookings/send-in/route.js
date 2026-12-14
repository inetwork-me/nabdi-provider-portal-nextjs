import { readCollection } from '@/lib/server/store'
import { bookingRoute, check, findScoped, patchRow, clientRow } from '@/lib/server/booking-actions'
import { activity } from '@/lib/domain/bookings'

/**
 * POST { id } → «دخّلها للطبيب»: a waiting patient goes in (flow check-in). Room = the doctor's room (users.room).
 * → { booking }
 */
export const POST = bookingRoute('check-in', async ({ body, now, branchIds, user }) => {
  const b = await findScoped('bookings', body.id, branchIds)
  check(b.status === 'waiting', 'wrongStatus')
  const users = await readCollection('users')
  const room = users.find((u) => u.id === b.doctorId)?.room ?? null
  const booking = await patchRow('bookings', b.id, (x) => ({
    ...x, status: 'in-session', sessionStartedAt: now, room, activity: [...x.activity, activity('sent-in', now, user.id, { room })],
  }))
  return { booking: clientRow(booking) }
})
