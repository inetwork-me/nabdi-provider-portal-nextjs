import { actionRoute } from '@/lib/server/actions'
import { check, findScoped, patchRow } from '@/lib/server/booking-actions'
import { readCollection } from '@/lib/server/store'
import { notifyPatient } from '@/lib/server/homecare-actions'
import { isDeclineReason } from '@/lib/server/finance-actions'
import { requestOverdue } from '@/lib/domain/finance'

/**
 * POST { requestId, reason, message } (flow refund) — Decline dialog (map §7.4). reason ∈ fully-delivered ·
 * after-deadline · other (422 reasonRequired); message 1–500 to the patient (422 messageRequired). Awaiting and inside
 * 48 h only (409 wrongStatus). The patient is told (outbox refund-declined) and may dispute with Nabdi.
 * → { request, channels }
 */
export const POST = actionRoute('refund', async ({ body, now, branchIds, user }) => {
  const rq = await findScoped('refundRequests', body.requestId, branchIds)
  check(isDeclineReason(body.reason), 'reasonRequired')
  check(typeof body.message === 'string' && body.message.trim().length > 0, 'messageRequired')
  check(body.message.length <= 500)
  check(rq.status === 'awaiting' && !requestOverdue(rq, now), 'wrongStatus')
  const request = await patchRow('refundRequests', rq.id, (x) => ({
    ...x, status: 'declined', decidedAt: now, decidedBy: user.id, declineReason: body.reason, declineMessage: body.message.trim(),
  }))
  const patients = await readCollection('patients')
  const patient = patients.find((p) => p.id === rq.patientId) ?? { id: rq.patientId }
  const channels = await notifyPatient('refund-declined', patient, { at: now, ref: rq.id, reason: body.reason })
  return { request, channels }
}, { module: 'finance' })
