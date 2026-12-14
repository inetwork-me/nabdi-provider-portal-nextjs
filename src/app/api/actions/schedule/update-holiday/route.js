import { actionRoute } from '@/lib/server/actions'
import { patchRow } from '@/lib/server/booking-actions'
import { askToPick, clearNotices, editableHoliday, holidayFields, holidayHits } from '@/lib/server/schedule-actions'
import { bookingRows } from '@/lib/server/schedule'

/**
 * POST { id, …the add-holiday fields } → edit a holiday IN PLACE (same id; review S3; flow leave-holidays, admin).
 * Patients are re-notified only when the dates / closure change (from, to, branches, mode, short hours):
 *   - bookings now affected that have no notice of this holiday yet → 'pick-new-time' notice (patients told)
 *   - bookings no longer affected that carry this holiday's notice → notice cleared (patients told, mock)
 * A name / ER-open only edit sends nothing. Errors: notFound · forbidden 403 (a holiday outside the user's branches,
 * or an all-branch holiday edited by a branch-scoped admin) · invalidBody · invalidTime.
 * → { holiday, told: [{ id, channels }], cleared: [id], changed: boolean } (toast T6 as on add)
 */
export const POST = actionRoute('leave-holidays', async ({ body, s, now, user }) => {
  const old = await editableHoliday(s, body.id)
  const f = holidayFields(body, s)
  const key = (h) => JSON.stringify([h.from, h.to ?? h.from, h.branchIds, h.mode, h.shortHours ?? null])
  const changed = key(old) !== key(f)
  const holiday = await patchRow('holidays', old.id, (x) => ({ ...x, ...f, updatedAt: now, updatedBy: user.id }))
  if (!changed) return { holiday, told: [], cleared: [], changed }
  const rows = await bookingRows()
  const hit = holidayHits(rows, holiday, { now })
  const hitIds = new Set(hit.map((r) => r.id))
  const fresh = hit.filter((r) => r.notice?.ref !== old.id).map((r) => r.id)
  const gone = rows.filter((r) => r.notice?.ref === old.id && !hitIds.has(r.id)).map((r) => r.id)
  const cleared = gone.length ? await clearNotices(old.id, { now, by: user.id, ids: gone }) : []
  const told = await askToPick(fresh, { now, by: user.id, reason: 'holiday', ref: old.id })
  return { holiday, told, cleared, changed }
}, { module: 'schedule' })
