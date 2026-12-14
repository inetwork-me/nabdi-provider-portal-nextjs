import { actionRoute } from '@/lib/server/actions'
import { updateCollection } from '@/lib/server/store'
import { clearNotices, editableHoliday } from '@/lib/server/schedule-actions'

/**
 * POST { id } → delete a holiday (flow leave-holidays, admin). The days open again for new bookings. Review S3: the
 * 'pick-new-time' notices it left on bookings are cleared (patients told, mock). Review S4: an all-branch holiday can
 * only be deleted by an all-branch admin; a holiday outside the user's branches → 403 forbidden.
 * → { id, cleared: [bookingId] }
 */
export const POST = actionRoute('leave-holidays', async ({ body, s, now, user }) => {
  const h = await editableHoliday(s, body.id)
  await updateCollection('holidays', (rows) => rows.filter((x) => x.id !== h.id))
  const cleared = await clearNotices(h.id, { now, by: user.id })
  return { id: h.id, cleared }
}, { module: 'schedule' })
