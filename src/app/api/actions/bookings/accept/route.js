import { readCollection } from '@/lib/server/store'
import { bookingRoute, check, findScoped, patchRow, insertRow, bookingRow, clientRow, newCode } from '@/lib/server/booking-actions'
import { replyState } from '@/lib/domain/timers'
import { activity, allowedChannels } from '@/lib/domain/bookings'

/**
 * POST { id } → accept a Nabdi request (flow reply-request; New requests «قبول»). The booking keeps the request's
 * number (NB-B-4821), status confirmed; the confirmation goes out on the patient's channels. A request past its
 * 15-min window is marked expired instead (409 requestExpired). → { request, booking }
 */
export const POST = bookingRoute('reply-request', async ({ body, now, branchIds, user }) => {
  const r = await findScoped('requests', body.id, branchIds)
  if (r.status === 'awaiting-reply' && replyState(r.createdAt, now) === 'expired') {
    await patchRow('requests', r.id, (x) => ({ ...x, status: 'expired', repliedAt: now, repliedBy: null }))
    check(false, 'requestExpired')
  }
  check(r.status === 'awaiting-reply', 'wrongStatus')
  const [patients, bookings, requests] = await Promise.all([readCollection('patients'), readCollection('bookings'), readCollection('requests')])
  check(!bookings.some((b) => b.id === r.id), 'wrongStatus')
  const channels = allowedChannels(['sms', 'whatsapp', 'app'], patients.find((p) => p.id === r.patientId)?.channels)
  const request = await patchRow('requests', r.id, (x) => ({ ...x, status: 'accepted', repliedBy: user.id, repliedAt: now }))
  const booking = await insertRow('bookings', bookingRow({
    ...r,
    requestId: r.id,
    status: 'confirmed',
    checkInCode: r.checkInCode ?? newCode([...bookings, ...requests]),
    note: { patient: r.note ?? null },
    requestedAt: r.createdAt,
    activity: [
      activity('requested', r.createdAt),
      activity('accepted', now, user.id),
      activity('confirmation-sent', now, null, { channels }),
    ],
  }))
  return { request: clientRow(request), booking: clientRow(booking) }
})
