import { actionRoute } from '@/lib/server/actions'
import { check, findScoped, patchRow } from '@/lib/server/booking-actions'
import { moveTo, askToPick, cancelWithRefund, outbox, rowBranches } from '@/lib/server/schedule-actions'
import { readScheduleSets, readPeople, bookingRows, leaveAffected, coversFor } from '@/lib/server/schedule'
import { LEAVE_HANDLINGS } from '@/lib/domain/leave'

/**
 * POST { id, handling?: 'move'|'patient-picks'|'cancel-refund', coverId?, check?: boolean, branchId? } → approve a pending leave
 * (Review leave 3.2, flow leave-holidays, admin). The affected bookings (the person's confirmed / rescheduled, not
 * checked in, not started yet, + awaiting requests on the leave's dates at EVERY branch of the person — review S7:
 * a leave closes the person everywhere) are handled:
 * - move: to `coverId` or the first same-clinic doctor free at every time (409 coverBusy when none / not free);
 *   each row gets doctorId = cover + activity 'moved' (from, to, channels, leaveId); patients told (mock outbox).
 * - patient-picks: rows keep their slot + `notice: { kind: 'pick-new-time' }` + activity 'notice'.
 * - cancel-refund: bookings cancelled (cancelReason 'doctor-leave'; auto provider-caused refund when paid online);
 *   awaiting requests declined 'doctor-leave'.
 * 0 affected → handling not needed (stored null). check: true → { count, rows (ids), covers } preview only.
 * The person's slots close at once (`reason: 'leave'`). The requester is told (outbox 'leave-approved').
 * Errors: notPending 409 · coverBusy 409 · invalidBody (handling missing with affected bookings).
 * → { leave, handling, count, moved: [{ id, channels }], cover: person|null }
 */
export const POST = actionRoute('leave-holidays', async ({ body, s, now, user }) => {
  const lv = await findScoped('leaves', body.id, rowBranches(s, body.branchId))
  check(lv.status === 'pending', 'notPending')
  const rows = await bookingRows()
  const items = leaveAffected(rows, lv, { now })
  let covers = []
  if (items.length) {
    const [sets, P] = await Promise.all([readScheduleSets(), readPeople()])
    covers = coversFor(sets, P, rows, { staffId: lv.staffId, branchId: lv.branchId, items })
  }
  if (body.check) return { count: items.length, ids: items.map((r) => r.id), covers }
  const handling = items.length ? body.handling : null
  if (items.length) check(LEAVE_HANDLINGS.includes(handling))
  let cover = null
  let moved = []
  const ids = items.map((r) => r.id)
  if (handling === 'move') {
    cover = body.coverId ? covers.find((c) => c.id === body.coverId) : covers[0]
    check(cover, 'coverBusy', 409, { count: items.length })
    moved = await moveTo(ids, cover.id, { now, by: user.id, leaveId: lv.id })
  } else if (handling === 'patient-picks') {
    moved = await askToPick(ids, { now, by: user.id, reason: 'doctor-leave', ref: lv.id })
  } else if (handling === 'cancel-refund') {
    moved = await cancelWithRefund(ids, { now, by: user.id, leaveId: lv.id })
  }
  const leave = await patchRow('leaves', lv.id, (x) => ({
    ...x, status: 'approved', decidedBy: user.id, decidedAt: now, handling, coverId: cover?.id ?? null,
    affectedIds: ids, movedCount: handling === 'move' ? moved.length : 0, handledCount: moved.length,
  }))
  await outbox([{ at: now, kind: 'leave-approved', ref: lv.id, by: user.id, to: { userId: lv.requestedBy ?? lv.staffId }, channels: ['app'] }])
  return { leave, handling, count: items.length, moved, cover }
}, { module: 'schedule' })
