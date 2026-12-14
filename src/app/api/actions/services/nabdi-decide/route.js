import { actionRoute, devOnly } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { findService, closeRequest, addLog } from '@/lib/server/service-actions'
import { readCollection } from '@/lib/server/store'
import { applyPrice } from '@/lib/domain/services'

/**
 * DEV ONLY (403 devOnly in production). POST { requestId, decision: 'approve'|'decline', reason?: {ar,en}|string }
 * → Nabdi's review decision, so the flow can be demoed end to end (map §5.6):
 * - approve price → price = requested (range re-based), `live`, 15% baseline reset to it (S5); approve new → `live`, visible true. Log 'approved'.
 * - decline price → back to `live` at the old price; decline new → `declined` + nabdiReason. Log 'declined'.
 * → { service, request }
 */
export const POST = actionRoute('edit-service', async ({ body, now, branchIds }) => {
  devOnly()
  check(['approve', 'decline'].includes(body.decision) && typeof body.requestId === 'string')
  const r = (await readCollection('serviceRequests')).find((x) => x.id === body.requestId)
  check(r, 'notFound')
  check(r.status === 'pending', 'notPending')
  const svc = await findService(r.serviceId, branchIds)
  const reason = body.reason ?? null
  const request = await closeRequest(r.id, body.decision === 'approve' ? 'approved' : 'declined', now, body.decision === 'decline' ? reason : null)
  let service
  if (body.decision === 'approve') {
    service = await patchRow('services', svc.id, (x) =>
      r.type === 'price'
        ? { ...applyPrice(x, r.toHalalas, now), approvedPriceHalalas: r.toHalalas, status: 'live', approved: true, pendingRequestId: null }
        : { ...x, approvedPriceHalalas: x.priceHalalas, status: 'live', approved: true, visible: true, pendingRequestId: null, updatedAt: now },
    )
  } else {
    service = await patchRow('services', svc.id, (x) =>
      r.type === 'price' ? { ...x, status: 'live', approved: true, pendingRequestId: null, updatedAt: now } : { ...x, status: 'declined', approved: false, visible: false, pendingRequestId: null, updatedAt: now },
    )
  }
  await addLog([{ at: now, service, kind: body.decision === 'approve' ? 'approved' : 'declined', from: r.fromHalalas, to: r.toHalalas, by: 'nabdi', result: body.decision === 'approve' ? 'approved' : 'declined', requestId: r.id }])
  return { service, request }
}, { module: 'services' })
