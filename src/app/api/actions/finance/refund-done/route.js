import { actionRoute, devOnly } from '@/lib/server/actions'
import { check, findScoped, patchRow } from '@/lib/server/booking-actions'

/**
 * DEV ONLY (403 devOnly in production). POST { refundId } (flow refund) → the gateway confirms the refund reached the
 * patient: a 'refunding' refund becomes 'done' (doneAt = now), so the request card / invoice show «رجعت» (review N12).
 * 409 wrongStatus when it is not refunding. → { refund }
 */
export const POST = actionRoute('refund', async ({ body, now, branchIds }) => {
  devOnly()
  const r = await findScoped('refunds', body.refundId, branchIds)
  check(r.status === 'refunding', 'wrongStatus')
  const refund = await patchRow('refunds', r.id, (x) => ({ ...x, status: 'done', doneAt: now }))
  return { refund }
}, { module: 'finance' })
