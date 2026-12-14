import { actionRoute } from '@/lib/server/actions'
import { check, findScoped, patchRow } from '@/lib/server/booking-actions'
import { outbox, rowBranches } from '@/lib/server/schedule-actions'

/**
 * POST { id, reason (3–500 chars), branchId? } → decline a pending leave (Decline leave 3.3, flow leave-holidays, admin).
 * The requester is told why (mock outbox 'leave-declined'); they can send a new request.
 * Errors: notPending 409 · reasonRequired 422. → { leave } (toast T5).
 */
export const POST = actionRoute('leave-holidays', async ({ body, s, now, user }) => {
  const reason = typeof body.reason === 'string' ? body.reason.trim() : ''
  check(reason.length >= 3 && reason.length <= 500, 'reasonRequired')
  const lv = await findScoped('leaves', body.id, rowBranches(s, body.branchId))
  check(lv.status === 'pending', 'notPending')
  const leave = await patchRow('leaves', lv.id, (x) => ({ ...x, status: 'declined', decidedBy: user.id, decidedAt: now, declineReason: reason }))
  await outbox([{ at: now, kind: 'leave-declined', ref: lv.id, by: user.id, reason, to: { userId: lv.requestedBy ?? lv.staffId }, channels: ['app'] }])
  return { leave }
}, { module: 'schedule' })
