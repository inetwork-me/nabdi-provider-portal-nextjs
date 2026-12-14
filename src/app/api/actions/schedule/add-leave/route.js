import { actionRoute } from '@/lib/server/actions'
import { check, insertRow } from '@/lib/server/booking-actions'
import { branchOf, staffAt, isDate, isTime, isText, cleanText, nextId, outbox, branchAdmins } from '@/lib/server/schedule-actions'
import { readScheduleSets, bookingRows, leaveAffected } from '@/lib/server/schedule'
import { dayOf } from '@/lib/domain/bookings'
import { LEAVE_TYPES } from '@/lib/domain/leave'

/**
 * POST { staffId?, branchId?, type: 'annual'|'sick'|'emergency', from, to (ISO dates), fromTime?: 'HH:MM', note?,
 *        reason? } → add a leave (Add leave 3.9, flow leave-holidays, need 'write').
 * - Admin (full): for anyone at the branch. 0 affected bookings → saved `approved` at once; with affected bookings →
 *   saved `pending` (the client then opens Review leave with the returned id).
 * - Request-only (every other role): for oneself only (staffId other than self → 403); always `pending`; the
 *   branch admins are told (mock outbox 'leave-request').
 * Errors: invalidBody · pastDate 422 (the leave ends before today — review N1) · overlap 409 (a pending/approved leave of the same person on those days) · notFound.
 * → { leave, affectedCount } (toast T9 «<name> · <d> <month>»).
 */
export const POST = actionRoute('leave-holidays', async ({ body, s, now, user, access }) => {
  const full = access === 'full'
  const staffId = full ? body.staffId : body.staffId ?? user.id
  check(full || staffId === user.id, 'forbidden', 403)
  const branchId = branchOf(s, body.branchId)
  const staff = await staffAt(staffId, branchId)
  check(LEAVE_TYPES.includes(body.type) && isDate(body.from) && isDate(body.to ?? body.from) && (body.to ?? body.from) >= body.from)
  check(body.fromTime == null || isTime(body.fromTime))
  check(isText(body.note, { max: 500 }) && isText(body.reason, { max: 200 }))
  const to = body.to ?? body.from
  check(to >= dayOf(now), 'pastDate', 422)
  const sets = await readScheduleSets()
  const clash = sets.leaves.find((l) => l.staffId === staff.id && ['pending', 'approved'].includes(l.status) && l.from <= to && (l.to ?? l.from) >= body.from)
  check(!clash, 'overlap', 409, { leaveId: clash?.id })
  const draft = { branchId, staffId: staff.id, from: body.from, to, fromTime: body.fromTime ?? null }
  const affected = leaveAffected(await bookingRows(), draft, { now })
  const approved = full && affected.length === 0
  const leave = await insertRow('leaves', {
    id: await nextId('leaves', 'LV'), ...draft, type: body.type, reason: cleanText(body.reason), note: cleanText(body.note),
    submittedAt: now, via: 'portal', requestedBy: user.id,
    status: approved ? 'approved' : 'pending', decidedBy: approved ? user.id : null, decidedAt: approved ? now : null, declineReason: null,
    handling: null, coverId: null, affectedIds: [], movedCount: 0,
  })
  if (!full) {
    const admins = await branchAdmins(branchId)
    await outbox(admins.map((id) => ({ at: now, kind: 'leave-request', ref: leave.id, by: user.id, to: { userId: id }, channels: ['app'] })))
  }
  return { leave, affectedCount: affected.length }
}, { module: 'schedule', need: 'write' })
