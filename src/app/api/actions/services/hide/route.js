import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { findService, addLog, assertCanHide } from '@/lib/server/service-actions'
import { canToggleVisible } from '@/lib/domain/services'

/**
 * POST { id } → visible: false (Visible switch, flow hide-service: admin any row; coordinator home-visit rows only — review S12, 403 otherwise). Off → «اخفها» (Hide alert 3.13); toast «hidden». Still bookable at the front desk and in case plans (brief §6d).
 * Only live / price-review rows (wrongStatus otherwise); already hidden → noChange. Log 'hidden' / 'hidden'. → { service }
 */
export const POST = actionRoute('hide-service', async ({ body, s, now, user, branchIds }) => {
  const svc = await findService(body.id, branchIds)
  assertCanHide(s, svc)
  check(canToggleVisible(svc), 'wrongStatus')
  check((svc.visible !== false) !== false, 'noChange')
  const service = await patchRow('services', svc.id, (x) => ({ ...x, visible: false, updatedAt: now }))
  await addLog([{ at: now, service, kind: 'hidden', by: user.id, result: 'hidden' }])
  return { service }
}, { module: 'services' })
