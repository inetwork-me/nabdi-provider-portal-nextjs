import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { branchOf } from '@/lib/server/schedule-actions'
import { readCollection } from '@/lib/server/store'

/** POST { branchId?, clinicId } → remove a clinic override (the clinic goes back to the branch length). → { rules } */
export const POST = actionRoute('slot-rules', async ({ body, s, now, user }) => {
  const branchId = branchOf(s, body.branchId)
  const old = (await readCollection('bookingRules')).find((x) => x.branchId === branchId)
  check(old && typeof body.clinicId === 'string' && old.clinicSlotMin?.[body.clinicId], 'notFound')
  const rules = await patchRow('bookingRules', old.id, (x) => {
    const { [body.clinicId]: _drop, ...rest } = x.clinicSlotMin
    return { ...x, clinicSlotMin: rest, updatedAt: now, updatedBy: user.id }
  })
  return { rules }
}, { module: 'schedule' })
