import { actionRoute } from '@/lib/server/actions'
import { findScoped } from '@/lib/server/booking-actions'
import { rowBranches } from '@/lib/server/schedule-actions'
import { updateCollection } from '@/lib/server/store'

/**
 * POST { id, branchId? } → delete a shift of the session's branches (S2: branchId = the page's ?branch=) (edit sheet «احذف الدوام», flow staff-schedules). Bookings
 * on it stay as they are (D6); the slot engine stops offering new times. → { id }
 */
export const POST = actionRoute('staff-schedules', async ({ body, s }) => {
  const x = await findScoped('shifts', body.id, rowBranches(s, body.branchId))
  await updateCollection('shifts', (rows) => rows.filter((r) => r.id !== x.id))
  return { id: x.id }
}, { module: 'schedule' })
