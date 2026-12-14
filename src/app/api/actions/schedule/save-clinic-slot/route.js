import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { branchOf } from '@/lib/server/schedule-actions'
import { readCollection } from '@/lib/server/store'
import { RULE_OPTIONS } from '@/lib/domain/availability'

/**
 * POST { branchId?, clinicId, slotMin } → set a clinic's slot length (Clinic slot length 3.7, flow slot-rules).
 * Overrides the branch length; the grid step = the override, no buffer. → { rules } (toast T3).
 */
export const POST = actionRoute('slot-rules', async ({ body, s, now, user }) => {
  const branchId = branchOf(s, body.branchId)
  check(RULE_OPTIONS.clinicSlotMin.includes(body.slotMin))
  const clinics = await readCollection('clinics')
  check(clinics.some((c) => c.id === body.clinicId && c.branchId === branchId), 'notFound')
  const old = (await readCollection('bookingRules')).find((x) => x.branchId === branchId)
  check(old, 'notFound')
  const rules = await patchRow('bookingRules', old.id, (x) => ({ ...x, clinicSlotMin: { ...(x.clinicSlotMin ?? {}), [body.clinicId]: body.slotMin }, updatedAt: now, updatedBy: user.id }))
  return { rules }
}, { module: 'schedule' })
