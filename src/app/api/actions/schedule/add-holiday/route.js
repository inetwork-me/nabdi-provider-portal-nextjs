import { actionRoute } from '@/lib/server/actions'
import { check, insertRow } from '@/lib/server/booking-actions'
import { isDate, isText, cleanText, validRange, nextId, askToPick } from '@/lib/server/schedule-actions'
import { bookingRows } from '@/lib/server/schedule'
import { affectedBookings, toMin } from '@/lib/domain/availability'
import { HOLIDAY_MODES } from '@/lib/domain/leave'

/**
 * POST { name: string|{ar,en} (1–60), from, to (ISO dates), branchIds: 'all'|[ids of the session's branches],
 *        mode: 'closed'|'short', shortHours?: { from, to } (required for short), erOpen?: boolean }
 * → add a holiday (Add holiday 3.4, flow leave-holidays, admin). The slot engine closes those days at once
 * (`reason: 'holiday'`; short → only the short hours are offered). Affected bookings (closed: all on those days;
 * short: those outside the short hours) keep their slot and get the 'pick-new-time' notice (patients told, mock).
 * → { holiday, told: [{ id, channels }] } (toast T6 «<name> · من <d> إلى <d> <month>»).
 */
export const POST = actionRoute('leave-holidays', async ({ body, s, now, user }) => {
  check(isText(body.name, { min: 1, max: 60, required: true }))
  check(isDate(body.from) && isDate(body.to ?? body.from) && (body.to ?? body.from) >= body.from)
  check(HOLIDAY_MODES.includes(body.mode))
  const ids = body.branchIds === 'all' ? 'all' : body.branchIds
  if (ids !== 'all') check(Array.isArray(ids) && ids.length > 0 && ids.every((b) => s.branches.some((x) => x.id === b)))
  const shortHours = body.mode === 'short' ? body.shortHours : null
  if (body.mode === 'short') check(validRange(shortHours?.from, shortHours?.to), 'invalidTime')
  const to = body.to ?? body.from
  const holiday = await insertRow('holidays', {
    id: await nextId('holidays', 'HD'), name: cleanText(body.name), from: body.from, to, branchIds: ids, mode: body.mode,
    shortHours: shortHours ? { from: shortHours.from, to: shortHours.to } : null, erOpen: Boolean(body.erOpen), createdBy: user.id, createdAt: now,
  })
  const scope = ids === 'all' ? 'all' : ids
  const hit = affectedBookings(await bookingRows(), { branchIds: scope, from: body.from, to }).filter((r) => {
    if (!shortHours) return true
    const m = toMin(r.startsAt.slice(11, 16))
    return m < toMin(shortHours.from) || m + (r.durationMin ?? 30) > toMin(shortHours.to)
  })
  const told = await askToPick(hit.map((r) => r.id), { now, by: user.id, reason: 'holiday', ref: holiday.id })
  return { holiday, told }
}, { module: 'schedule' })
