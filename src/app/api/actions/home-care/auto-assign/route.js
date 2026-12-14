import { actionRoute } from '@/lib/server/actions'
import { check } from '@/lib/server/booking-actions'
import { ActionError } from '@/lib/server/http'
import { assignVisit, homeCareBranchIds, readCtx } from '@/lib/server/homecare-actions'
import { autoAssignPlan } from '@/lib/domain/homecare'

/**
 * POST { check?, ids? } (flow dispatch) — «وزّع تلقائي» (map §7.2). Today's awaiting visits in scope (or `ids` of them),
 * by time; nearest eligible practitioner (in-area first), loads updated as it goes; deterministic.
 * 409 nothingToAssign when none await. check: true → the preview, nothing written.
 * Run: every placed visit is assigned (auto: true), patients told; 409 unavailable { unplaced } when none could be placed.
 * → { assigned[{ id, practitionerId, km, time, patient{ id, name, sex }, practitioner{ id, name, sex } }],
 *     unplaced[{ id, reason }], lateNotes[{ practitionerId, lateMin, visitId }] (D5: ≥ 10 min late → note only), count }
 */
export const POST = actionRoute('dispatch', async ({ body, s, now, branchIds, user }) => {
  const ids = homeCareBranchIds(s, branchIds)
  const ctx = await readCtx()
  const today = now.slice(0, 10)
  let awaiting = ctx.visits.filter((v) => ids.includes(v.branchId) && v.status === 'awaiting-assignment' && v.date === today)
  if (body.ids != null) {
    check(Array.isArray(body.ids) && body.ids.length <= 100)
    awaiting = awaiting.filter((v) => body.ids.includes(v.id))
  }
  check(awaiting.length > 0, 'nothingToAssign')
  const c = { practitioners: ctx.practitioners.filter((p) => ids.includes(p.branchId)), visits: ctx.visits, districts: ctx.districts }
  const plan = autoAssignPlan(awaiting, c)
  const rows = plan.assigned.map((a) => {
    const v = awaiting.find((x) => x.id === a.id)
    const p = ctx.patients.find((x) => x.id === v.patientId)
    const pr = c.practitioners.find((x) => x.id === a.practitionerId)
    return { ...a, time: v.time, patient: { id: p?.id ?? null, name: p?.name ?? null, sex: p?.sex ?? null }, practitioner: { id: pr.id, name: pr.name, sex: pr.sex } }
  })
  const result = { assigned: rows, unplaced: plan.unplaced, lateNotes: plan.lateNotes, count: rows.length }
  if (body.check) return result
  if (!rows.length) throw new ActionError('unavailable', 409, { unplaced: plan.unplaced })
  for (const a of plan.assigned) {
    const v = awaiting.find((x) => x.id === a.id)
    const prac = c.practitioners.find((x) => x.id === a.practitionerId)
    await assignVisit(v, prac, { now, by: user.id, auto: true, patients: ctx.patients })
  }
  return result
}, { module: 'home-care' })
