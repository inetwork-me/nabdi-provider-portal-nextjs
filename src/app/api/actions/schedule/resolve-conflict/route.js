import { actionRoute } from '@/lib/server/actions'
import { check, findScoped, patchRow } from '@/lib/server/booking-actions'
import { moveTo, outbox, branchAdmins, rowBranches } from '@/lib/server/schedule-actions'
import { readScheduleSets, readPeople, bookingRows, coversFor } from '@/lib/server/schedule'
import { updateCollection } from '@/lib/server/store'
import { affectedBookings, fromMin, shiftsOverlap, toMin } from '@/lib/domain/availability'

/**
 * POST { shiftId (this branch's shift), otherId (the clashing shift at another branch), option: 'trim'|'cancel-other',
 *        coverId?, check?: boolean, branchId? (S2: the page's ?branch=) } (Resolve conflict 3.5, flow schedule-conflict, admin).
 * - trim «خلّ دوام العزيزية لين 4:00 م»: this shift ends where the other starts (or starts where it ends). This
 *   doctor's bookings here that no longer fit move to the first same-clinic doctor free at every time (or coverId);
 *   none free → 409 coverBusy. Patients told (mock outbox).
 * - cancel-other «نلغي دوام الملز هاليوم»: the other branch's shift is deleted and its admins are told (outbox
 *   'shift-cancelled'). Bookings there are kept as they are (D6); `otherBookings` says how many.
 * check: true → preview, nothing saved. → { option, shift, from, to, moved: [{ id, channels }], cover (person|null),
 *   count, otherBookings, notified: [userId] } (toast T7 «دوام العزيزية ينتهي 4:00 م»).
 */
export const POST = actionRoute('schedule-conflict', async ({ body, s, now, user }) => {
  check(['trim', 'cancel-other'].includes(body.option))
  const shift = await findScoped('shifts', body.shiftId, rowBranches(s, body.branchId))
  const sets = await readScheduleSets()
  const other = sets.shifts.find((x) => x.id === body.otherId)
  check(other && other.branchId !== shift.branchId && shiftsOverlap(shift, other), 'notFound')
  const rows = await bookingRows()
  const dayRows = (b) => affectedBookings(rows, { staffId: shift.staffId, branchIds: [b], from: shift.date, to: shift.date, after: now })
  if (body.option === 'cancel-other') {
    const otherBookings = dayRows(other.branchId).filter((r) => {
      const m = toMin(r.startsAt.slice(11, 16))
      return m >= toMin(other.from) && m < toMin(other.to)
    }).length
    const admins = await branchAdmins(other.branchId)
    if (body.check) return { option: body.option, shift, other, otherBookings, notified: admins, count: 0, moved: [], cover: null }
    await updateCollection('shifts', (xs) => xs.filter((x) => x.id !== other.id))
    await outbox(admins.map((id) => ({ at: now, kind: 'shift-cancelled', ref: other.id, by: user.id, branchId: other.branchId, staffId: other.staffId, date: other.date, to: { userId: id }, channels: ['app'] })))
    return { option: body.option, shift, other, otherBookings, notified: admins, count: 0, moved: [], cover: null }
  }
  // trim
  let from = toMin(shift.from)
  let to = toMin(shift.to)
  if (toMin(other.from) > from) to = toMin(other.from)
  else if (toMin(other.to) < to) from = toMin(other.to)
  else check(false, 'invalidTime') // the other shift covers this one entirely: cancel one of them instead
  check(from < to, 'invalidTime')
  const items = dayRows(shift.branchId).filter((r) => {
    const m = toMin(r.startsAt.slice(11, 16))
    return m < from || m + (r.durationMin ?? 30) > to
  })
  let cover = null
  if (items.length) {
    const P = await readPeople()
    const covers = coversFor(sets, P, rows, { staffId: shift.staffId, branchId: shift.branchId, items })
    cover = body.coverId ? covers.find((c) => c.id === body.coverId) : covers[0]
    check(cover, 'coverBusy', 409, { count: items.length })
  }
  const next = { from: fromMin(from), to: fromMin(to) }
  if (body.check) return { option: body.option, shift, other, ...next, count: items.length, cover, moved: [], otherBookings: 0, notified: [] }
  const saved = await patchRow('shifts', shift.id, (x) => ({ ...x, kind: 'custom', ...next, updatedAt: now, updatedBy: user.id }))
  const moved = cover ? await moveTo(items.map((r) => r.id), cover.id, { now, by: user.id, reason: 'conflict' }) : []
  return { option: body.option, shift: saved, other, ...next, count: items.length, cover, moved, otherBookings: 0, notified: [] }
}, { module: 'schedule' })
