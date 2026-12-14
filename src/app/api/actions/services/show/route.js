import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { findService, addLog, assertCanHide } from '@/lib/server/service-actions'
import { canToggleVisible } from '@/lib/domain/services'

/**
 * POST { id } → visible: true (Visible switch, flow hide-service: admin any row; coordinator home-visit rows only — review S12, 403 otherwise). On → shown to patients again at once; toast «shown» (copy written, not drawn).
 * Only live / price-review rows (wrongStatus otherwise); already shown → noChange. Log 'shown' / 'shown'. → { service }
 */
export const POST = actionRoute('hide-service', async ({ body, s, now, user, branchIds }) => {
  const svc = await findService(body.id, branchIds)
  assertCanHide(s, svc)
  check(canToggleVisible(svc), 'wrongStatus')
  check((svc.visible !== false) !== true, 'noChange')
  const service = await patchRow('services', svc.id, (x) => ({ ...x, visible: true, updatedAt: now }))
  await addLog([{ at: now, service, kind: 'shown', by: user.id, result: 'shown' }])
  return { service }
}, { module: 'services' })
