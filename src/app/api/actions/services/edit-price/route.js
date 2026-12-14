import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { findService, assertCanEdit, addRequest, closeRequest, addLog, isPrice } from '@/lib/server/service-actions'
import { readCollection } from '@/lib/server/store'
import { applyPrice, priceDecisionFor } from '@/lib/domain/services'

/**
 * POST { id, priceHalalas, reason?: string (3–500, required over the limit), check?: boolean }
 * → change a list price (Edit price 3.11 / 3.12, flow edit-service). The 15% rule (domain/pricing), measured from
 * the last Nabdi-approved price `approvedPriceHalalas` (review S5: edits can't be chained; Nabdi's approval resets it):
 * - within allowedRange(baseline) → 'apply': price set at once, case-plan min/max re-based, log 'price' / 'applied'.
 * - outside → 'review': a 'price' request to Nabdi, status 'price-review', the current price stays live until
 *   approved; log 'price' / 'waiting'. A service already in price-review gets its open request replaced
 *   (the old one 'withdrawn'), so «عدّل الطلب» works from the Pending card.
 * Booked appointments keep their stored price. check: true → { decision, changePct, range } only.
 * Errors: wrongStatus (pending / declined) · noChange 422 · reasonRequired 422.
 * → { service, decision: 'apply'|'review', changePct (vs the baseline), range, baseline, request|null } (toast «price» / «review»)
 */
export const POST = actionRoute('edit-service', async ({ body, s, now, user, branchIds }) => {
  check(isPrice(body.priceHalalas))
  const svc = await findService(body.id, branchIds)
  assertCanEdit(s, svc)
  check(['live', 'price-review'].includes(svc.status), 'wrongStatus')
  check(body.priceHalalas !== svc.priceHalalas, 'noChange')
  const d = priceDecisionFor(svc, body.priceHalalas)
  if (body.check) return { decision: d.decision, changePct: d.changePct, range: d.range, baseline: d.baseline }
  const reason = typeof body.reason === 'string' ? body.reason.trim() : ''
  if (d.decision === 'review') check(reason.length >= 3 && reason.length <= 500, 'reasonRequired')
  else check(reason.length <= 500)
  if (svc.pendingRequestId) {
    const old = (await readCollection('serviceRequests')).find((r) => r.id === svc.pendingRequestId)
    if (old?.status === 'pending') {
      await closeRequest(old.id, 'withdrawn', now)
      await addLog([{ at: now, service: svc, kind: 'withdrawn', from: old.fromHalalas, to: old.toHalalas, by: user.id, result: 'withdrawn', requestId: old.id }])
    }
  }
  if (d.decision === 'apply') {
    const service = await patchRow('services', svc.id, (x) => ({ ...applyPrice(x, body.priceHalalas, now), status: 'live', approved: true, pendingRequestId: null }))
    await addLog([{ at: now, service, kind: 'price', from: svc.priceHalalas, to: body.priceHalalas, by: user.id, result: 'applied' }])
    return { service, decision: d.decision, changePct: d.changePct, range: d.range, baseline: d.baseline, request: null }
  }
  const request = await addRequest({
    service: svc, type: 'price', fromHalalas: svc.priceHalalas, toHalalas: body.priceHalalas, changePct: d.changePct, reason, by: user.id, at: now, branchId: svc.branchId,
  })
  const service = await patchRow('services', svc.id, (x) => ({ ...x, status: 'price-review', approved: true, pendingRequestId: request.id, updatedAt: now }))
  await addLog([{ at: now, service, kind: 'price', from: svc.priceHalalas, to: body.priceHalalas, by: user.id, result: 'waiting', requestId: request.id }])
  return { service, decision: d.decision, changePct: d.changePct, range: d.range, baseline: d.baseline, request }
}, { module: 'services', need: 'write' })
