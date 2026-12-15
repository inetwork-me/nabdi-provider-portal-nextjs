import { actionRoute } from '@/lib/server/actions'
import { check } from '@/lib/server/booking-actions'
import { ActionError } from '@/lib/server/http'
import { assignVisit, homeCareReadIds, readCtx } from '@/lib/server/homecare-actions'
import { autoAssignPlan, eligibility } from '@/lib/domain/homecare'

/**
 * POST { check?, ids? } (flow dispatch) — «وزّع تلقائي» (map §7.2). Today's awaiting visits in scope (or `ids` of them),
 * by time; nearest eligible practitioner (in-area first), loads updated as it goes; deterministic.
 * 409 nothingToAssign when none await. check: true → the preview, nothing written.
 * Run: every placed visit is assigned (auto: true), patients told; 409 unavailable { unplaced } when none could be placed.
 * N12: pass the previewed `pairs` [{ id, practitionerId }] with the run; they are re-validated (still awaiting, still
 * eligible with the loads as they go) and must equal a fresh plan, else 409 previewChanged { preview } and nothing is
 * written (the dialog shows the new preview).
 * → { assigned[{ id, practitionerId, km, time, patient{ id, name, sex }, practitioner{ id, name, sex } }],
 *     unplaced[{ id, reason }], lateNotes[{ practitionerId, lateMin, visitId }] (D5: ≥ 10 min late → note only), count }
 */
export const POST = actionRoute('dispatch', async ({ body, s, now, branchIds, user }) => {
  // v1.1 decision 5: branches with Home care on, and those «closing down» (their open visits still get assigned).
  const ids = homeCareReadIds(s, branchIds)
  const ctx = await readCtx()
  const today = now.slice(0, 10)
  let awaiting = ctx.visits.filter((v) => ids.includes(v.branchId) && v.status === 'awaiting-assignment' && v.date === today)
  if (body.ids != null) {
    check(Array.isArray(body.ids) && body.ids.length <= 100)
    awaiting = awaiting.filter((v) => body.ids.includes(v.id))
  }
  check(awaiting.length > 0, 'nothingToAssign')
  const c = { practitioners: ctx.practitioners.filter((p) => ids.includes(p.branchId)), visits: ctx.visits, districts: ctx.districts, now }
  const plan = autoAssignPlan(awaiting, c)
  const rows = plan.assigned.map((a) => {
    const v = awaiting.find((x) => x.id === a.id)
    const p = ctx.patients.find((x) => x.id === v.patientId)
    const pr = c.practitioners.find((x) => x.id === a.practitionerId)
    return { ...a, time: v.time, patient: { id: p?.id ?? null, name: p?.name ?? null, sex: p?.sex ?? null }, practitioner: { id: pr.id, name: pr.name, sex: pr.sex } }
  })
  const result = { assigned: rows, unplaced: plan.unplaced, lateNotes: plan.lateNotes, count: rows.length }
  if (body.check) return result
  if (body.pairs != null) {
    check(Array.isArray(body.pairs) && body.pairs.length <= 100 && body.pairs.every((x) => x && typeof x.id === 'string' && typeof x.practitionerId === 'string'))
    const work = ctx.visits.map((x) => ({ ...x }))
    const valid = body.pairs.every((pair) => {
      const v = work.find((x) => x.id === pair.id && x.status === 'awaiting-assignment' && awaiting.some((a) => a.id === x.id))
      const pr = c.practitioners.find((x) => x.id === pair.practitionerId)
      if (!v || !pr || !eligibility(pr, v, { visits: work, districts: c.districts, now }).ok) return false
      Object.assign(v, { status: 'assigned', practitionerId: pr.id })
      return true
    })
    const same = valid && body.pairs.length === plan.assigned.length && plan.assigned.every((a) => body.pairs.some((x) => x.id === a.id && x.practitionerId === a.practitionerId))
    if (!same) throw new ActionError('previewChanged', 409, { preview: result })
  }
  if (!rows.length) throw new ActionError('unavailable', 409, { unplaced: plan.unplaced })
  for (const a of plan.assigned) {
    const v = awaiting.find((x) => x.id === a.id)
    const prac = c.practitioners.find((x) => x.id === a.practitionerId)
    await assignVisit(v, prac, { now, by: user.id, auto: true, patients: ctx.patients })
  }
  return result
}, { module: 'home-care' })
