import { actionRoute } from '@/lib/server/actions'
import { check, findScoped } from '@/lib/server/booking-actions'
import { updateCollection } from '@/lib/server/store'
import { rowBranches } from '@/lib/server/schedule-actions'

/** POST { id, branchId? } → delete a special-hours period of the session's branches (flow working-days). → { id } */
export const POST = actionRoute('working-days', async ({ body, s }) => {
  check(typeof body.id === 'string')
  const p = await findScoped('specialHours', body.id, rowBranches(s, body.branchId))
  await updateCollection('specialHours', (rows) => rows.filter((x) => x.id !== p.id))
  return { id: p.id }
}, { module: 'schedule' })
