import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { branchOf, rowBranches, staffAt, isDate, validRange, nextId, hijriMonthEnd, clashesOf } from '@/lib/server/schedule-actions'
import { readScheduleSets, ctxFor } from '@/lib/server/schedule'
import { updateCollection } from '@/lib/server/store'
import { branchDay, presetFor, shiftsOverlap } from '@/lib/domain/availability'
import { addDays } from '@/lib/dates'

/**
 * POST { id?, branchId?, staffId, date, kind: 'morning'|'evening'|'custom', from?, to? (custom only; presets fill
 *        them: morning 08–16, evening 14–22, Saturday evening 16–22), repeat?: boolean, check?: boolean,
 *        acceptConflict?: boolean }
 * Add (or edit, with id) a shift (Add / edit shift sheet 3.1, flow staff-schedules, admin).
 * - repeat → one shift per same weekday from `date` to the end of that Hijri month («كرره كل أسبوع لين آخر رجب»);
 *   closed branch days and days the staff already works at this branch are skipped. Edit never repeats.
 * - check: true → dry run, nothing saved: { dates, conflicts } (the in-sheet warning Alert).
 * - A cross-branch overlap (same staff, same day, another branch) → 409 conflict { conflicts } unless
 *   acceptConflict: true; then the shifts are saved and the client opens Resolve conflict with the returned conflicts.
 * - Same-branch overlap → 409 overlap. Closed day (first date) → 422 closedDay { reason }.
 * → { shifts: [saved], conflicts: [{ shiftId, date, other: { id, branchId, from, to } }] } (toast T2).
 */
export const POST = actionRoute('staff-schedules', async ({ body, s, now, user }) => {
  check(isDate(body.date) && ['morning', 'evening', 'custom'].includes(body.kind))
  const sets = await readScheduleSets()
  // S2: an edit finds the shift in the page's branch (body.branchId) or any branch the user can open.
  const old = body.id ? sets.shifts.find((x) => x.id === body.id && rowBranches(s, body.branchId).includes(x.branchId)) : null
  if (body.id) check(old, 'notFound')
  const branchId = old ? old.branchId : branchOf(s, body.branchId)
  const staff = await staffAt(body.staffId, branchId)
  const timesFor = (date) => (body.kind === 'custom' ? { from: body.from, to: body.to } : presetFor(body.kind, date))
  if (body.kind === 'custom') check(validRange(body.from, body.to), 'invalidTime')
  const ctx = ctxFor(sets, branchId)
  const first = branchDay(ctx, body.date)
  check(first.open, 'closedDay', 422, { reason: first.reason })
  let dates = [body.date]
  if (body.repeat && !old) {
    const end = hijriMonthEnd(body.date)
    for (let d = addDays(body.date, 7); d <= end; d = addDays(d, 7)) if (branchDay(ctx, d).open) dates.push(d)
  }
  const others = sets.shifts.filter((x) => x.id !== old?.id)
  const draft = dates.map((date) => ({ id: old?.id ?? null, branchId, staffId: staff.id, date, kind: body.kind, ...timesFor(date) }))
  // Same-branch overlap: refuse on the first date; skip repeated dates that already have a shift here.
  check(!others.some((x) => x.branchId === branchId && shiftsOverlap(x, draft[0])), 'overlap', 409)
  const keep = draft.filter((d, i) => i === 0 || !others.some((x) => x.branchId === branchId && x.staffId === d.staffId && x.date === d.date))
  dates = keep.map((d) => d.date)
  const conflictsOf = (rows) => rows.flatMap((d) => clashesOf(d, others).map((o) => ({ shiftId: d.id, date: d.date, other: o })))
  if (body.check) return { dates, conflicts: conflictsOf(keep) }
  const pre = conflictsOf(keep)
  if (pre.length && !body.acceptConflict) check(false, 'conflict', 409, { conflicts: pre })
  let saved
  if (old) {
    saved = [await patchRow('shifts', old.id, (x) => ({ ...x, kind: body.kind, ...timesFor(x.date), updatedAt: now, updatedBy: user.id }))]
  } else {
    let n = Number((await nextId('shifts', 'SF', 4)).slice(3))
    const repeatId = keep.length > 1 ? `RP-${staff.id}-${body.date}` : null
    saved = keep.map((d) => ({ ...d, id: `SF-${String(n++).padStart(4, '0')}`, room: staff.room ?? null, repeatId, createdBy: user.id, createdAt: now }))
    await updateCollection('shifts', (rows) => [...rows, ...saved])
  }
  return { shifts: saved, conflicts: conflictsOf(saved) }
}, { module: 'schedule' })
