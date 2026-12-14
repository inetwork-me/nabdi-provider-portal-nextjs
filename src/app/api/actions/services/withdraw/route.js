import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { findService, assertCanEdit, closeRequest, addLog } from '@/lib/server/service-actions'
import { readCollection } from '@/lib/server/store'

/**
 * POST { id } (service id) → withdraw its open Nabdi request (Withdraw alert 3.14, flow edit-service).
 * A new service leaves the catalog (soft delete, log kept); a price change goes back to `live` at the current price.
 * Log 'withdrawn' / 'withdrawn'. Errors: wrongStatus (no pending request). → { service, request, removed } (toast «withdrawn»)
 */
export const POST = actionRoute('edit-service', async ({ body, s, now, user, branchIds }) => {
  const svc = await findService(body.id, branchIds)
  assertCanEdit(s, svc)
  const open = svc.pendingRequestId ? (await readCollection('serviceRequests')).find((r) => r.id === svc.pendingRequestId) : null
  check(open?.status === 'pending' && ['pending', 'price-review'].includes(svc.status), 'wrongStatus')
  const request = await closeRequest(open.id, 'withdrawn', now)
  const removed = svc.status === 'pending'
  const service = await patchRow('services', svc.id, (x) =>
    removed ? { ...x, pendingRequestId: null, deletedAt: now, updatedAt: now } : { ...x, status: 'live', approved: true, pendingRequestId: null, updatedAt: now },
  )
  await addLog([{ at: now, service, kind: 'withdrawn', from: open.fromHalalas, to: open.toHalalas, by: user.id, result: 'withdrawn', requestId: open.id }])
  return { service, request, removed }
}, { module: 'services', need: 'write' })
