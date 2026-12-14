import { actionRoute, devOnly } from '@/lib/server/actions'
import { check, findScoped, patchRow } from '@/lib/server/booking-actions'
import { readCollection } from '@/lib/server/store'
import { assertRefundable, isRefundReason, refundAndTell } from '@/lib/server/finance-actions'
import { requestOverdue } from '@/lib/domain/finance'

/**
 * DEV ONLY (403 devOnly in production). POST { requestId, outcome: 'approve'|'decline', dispute? } (flow refund) —
 * Nabdi's decision on a request that is with Nabdi: declined + disputed by the patient, or left unanswered past 48 h
 * (lead: never auto-approved). With `dispute: true` on a declined request it first records the patient's dispute.
 * 409 notDisputed otherwise. approve → refund (RF, credit note, by 'nabdi'); decline → 'nabdi-declined'.
 * → { request, refund | null }
 */
export const POST = actionRoute('refund', async ({ body, now, branchIds }) => {
  devOnly()
  check(['approve', 'decline'].includes(body.outcome))
  const rq = await findScoped('refundRequests', body.requestId, branchIds)
  const withNabdi = rq.status === 'disputed' || rq.status === 'with-nabdi' || requestOverdue(rq, now) || (rq.status === 'declined' && body.dispute === true)
  check(withNabdi, 'notDisputed')
  if (body.outcome === 'decline') {
    const request = await patchRow('refundRequests', rq.id, (x) => ({ ...x, status: 'nabdi-declined', dispute: { ...(x.dispute ?? {}), decidedAt: now, outcome: 'decline' } }))
    return { request, refund: null }
  }
  const payment = (await readCollection('payments')).find((p) => p.id === rq.paymentId)
  check(payment, 'notFound')
  const rest = assertRefundable(payment)
  const out = await refundAndTell(payment, Math.min(rq.amountHalalas, rest), { now, reason: isRefundReason(rq.reason) ? rq.reason : 'not-done', by: 'nabdi', requestId: rq.id, causedBy: 'patient' })
  const request = await patchRow('refundRequests', rq.id, (x) => ({ ...x, status: 'approved', refundId: out.refund.id, dispute: { ...(x.dispute ?? {}), decidedAt: now, outcome: 'approve' } }))
  return { request, refund: out.refund }
}, { module: 'finance' })
