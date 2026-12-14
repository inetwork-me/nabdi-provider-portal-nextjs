import { bookingRoute, check, findScoped, patchRow, shortText, clientRow } from '@/lib/server/booking-actions'
import { DECLINE_REASONS } from '@/lib/domain/bookings'

/**
 * POST { id, reason: 'no-slot'|'doctor-leave'|'not-offered'|'other', note? } → decline a Nabdi request (flow
 * reply-request; Decline dialog 31:10476). The patient is told the reason and offered other times. → { request }
 */
export const POST = bookingRoute('reply-request', async ({ body, now, branchIds, user }) => {
  check(DECLINE_REASONS.includes(body.reason) && shortText(body.note, 500))
  const r = await findScoped('requests', body.id, branchIds)
  check(r.status === 'awaiting-reply', 'wrongStatus')
  const request = await patchRow('requests', r.id, (x) => ({
    ...x, status: 'declined', decline: { reason: body.reason, note: body.note?.trim() || null }, repliedBy: user.id, repliedAt: now,
  }))
  return { request: clientRow(request) }
})
