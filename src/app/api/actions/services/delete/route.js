import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { findService, assertCanEdit, addLog } from '@/lib/server/service-actions'

/**
 * POST { id } → delete a DECLINED service (Delete alert 3.15, flow edit-service): soft delete (`deletedAt`), it
 * «تبقى بسجل التغييرات» (log 'deleted' / 'deleted'). Errors: wrongStatus (only declined rows). → { id } (toast «deleted»)
 */
export const POST = actionRoute('edit-service', async ({ body, s, now, user, branchIds }) => {
  const svc = await findService(body.id, branchIds)
  assertCanEdit(s, svc)
  check(svc.status === 'declined', 'wrongStatus')
  const service = await patchRow('services', svc.id, (x) => ({ ...x, deletedAt: now, visible: false, pendingRequestId: null, updatedAt: now }))
  await addLog([{ at: now, service, kind: 'deleted', by: user.id, result: 'deleted' }])
  return { id: service.id }
}, { module: 'services', need: 'write' })
