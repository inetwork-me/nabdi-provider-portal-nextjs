import { actionRoute } from '@/lib/server/actions'
import { check } from '@/lib/server/booking-actions'
import { readCollection, updateCollection } from '@/lib/server/store'

/**
 * POST { id } → delete a holiday the session can see (flow leave-holidays, admin). The days open again for new
 * bookings; notices already sent stay on the bookings. → { id }
 */
export const POST = actionRoute('leave-holidays', async ({ body, s }) => {
  check(typeof body.id === 'string')
  const h = (await readCollection('holidays')).find((x) => x.id === body.id)
  check(h && (h.branchIds === 'all' || h.branchIds.some((b) => s.branches.some((x) => x.id === b))), 'notFound')
  await updateCollection('holidays', (rows) => rows.filter((x) => x.id !== h.id))
  return { id: h.id }
}, { module: 'schedule' })
