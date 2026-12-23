import { actionRoute } from '@/lib/server/actions'
import { check, findScoped, patchRow } from '@/lib/server/booking-actions'
import { readCollection } from '@/lib/server/store'
import { assertRefundable, isRefundReason, refundAndTell } from '@/lib/server/finance-actions'
import { requestOverdue } from '@/lib/domain/finance'
import { DESTINATIONS } from '@/lib/domain/time-offer'

/**
 * POST { requestId } (flow refund) — Approve alert «وافق وارجع المبلغ» on a patient's refund request (map §7.4).
 * Only an awaiting request inside its 48 h (409 wrongStatus; past 48 h it is with Nabdi). The refund (RF, credit note)
 * is the requested amount (capped at the refundable rest); status approved. → { request, refund, effect, channels }
 */
export const POST = actionRoute('refund', async ({ body, now, branchIds, user }) => {
  const rq = await findScoped('refundRequests', body.requestId, branchIds)
  check(rq.status === 'awaiting' && !requestOverdue(rq, now), 'wrongStatus')
  // v1.3: optional destination (default 'original'; the drawn Approve alert has no field, Figma 2002:2).
  const destination = body.destination ?? undefined
  check(destination === undefined || DESTINATIONS.includes(destination), 'destinationRequired')
  const payment = (await readCollection('payments')).find((p) => p.id === rq.paymentId)
  check(payment, 'notFound')
  const rest = assertRefundable(payment)
  const amount = Math.min(rq.amountHalalas, rest)
  const out = await refundAndTell(payment, amount, { now, reason: isRefundReason(rq.reason) ? rq.reason : 'not-done', by: user.id, requestId: rq.id, causedBy: 'patient', kind: amount === rest ? 'full' : 'partial', destination })
  const request = await patchRow('refundRequests', rq.id, (x) => ({ ...x, status: 'approved', decidedAt: now, decidedBy: user.id, refundId: out.refund.id }))
  return { request, refund: out.refund, effect: out.effect, channels: out.channels }
}, { module: 'finance' })
