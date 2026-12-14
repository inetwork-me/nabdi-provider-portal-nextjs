import { contractRates } from '@/lib/server/contract'
import { actionRoute, devOnly } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { act, clientVisit, findVisit, notifyPatient, patchPlanSession, readCtx } from '@/lib/server/homecare-actions'
import { eligibility, moneyHeld } from '@/lib/domain/homecare'

/**
 * DEV ONLY (403 devOnly in production). POST { id, answer: 'accept'|'decline' } (flow substitute) — the patient's reply
 * to a substitute request, simulated (map §7.3); the real reply webhook must run the same rules. 409 notPending without
 * a pending request.
 * accept (B1) → only while the visit is still `assigned` / `on-the-way` AND the substitute is still eligible (re-checked
 * live: booked since, paused, on leave, on another live visit …). Then the visit moves to the substitute:
 * practitionerId = to, status `assigned` (the new practitioner hasn't left yet), field cleared, money held; the plan
 * session follows; activity substitute-accepted + assigned { substitute: true }.
 * Otherwise the request becomes `expired` (expiredReason 'visit-started' | 'unavailable'), NOTHING else on the visit
 * changes, and the patient is told (outbox substitute-expired { reason }) — «الزيارة بدأت، ما تغيّر شي».
 * decline → the original stays (declined).
 * → { visit, outcome: 'accepted' | 'declined' | 'expired', reason? }
 */
export const POST = actionRoute('substitute', async ({ body, s, now, branchIds, access }) => {
  devOnly()
  check(['accept', 'decline'].includes(body.answer))
  const v = await findVisit(body.id, { s, branchIds, access })
  check(v.substitution?.status === 'pending', 'notPending')
  const ctx = await readCtx()
  const patient = ctx.patients.find((p) => p.id === v.patientId) ?? { id: v.patientId }
  const to = v.substitution.to
  if (body.answer === 'decline') {
    const visit = await patchRow('visits', v.id, (x) => ({
      ...x, substitution: { ...x.substitution, status: 'declined', answeredAt: now },
      activity: [...(x.activity ?? []), act('substitute-declined', now, 'patient', { practitionerId: to })],
    }))
    return { visit: clientVisit(visit), outcome: 'declined' }
  }
  let reason = null
  if (!['assigned', 'on-the-way'].includes(v.status)) reason = 'visit-started'
  else {
    const prac = ctx.practitioners.find((p) => p.id === to && p.branchId === v.branchId)
    const e = prac ? eligibility(prac, v, { visits: ctx.visits, districts: ctx.districts, now }) : null
    if (!e?.ok) reason = 'unavailable'
  }
  if (reason) {
    const visit = await patchRow('visits', v.id, (x) => ({
      ...x, substitution: { ...x.substitution, status: 'expired', expiredReason: reason, answeredAt: now },
      activity: [...(x.activity ?? []), act('substitute-expired', now, 'patient', { practitionerId: to, reason })],
    }))
    await notifyPatient('substitute-expired', patient, { at: now, ref: v.id, practitionerId: to, reason })
    return { visit: clientVisit(visit), outcome: 'expired', reason }
  }
  const rates = await contractRates()
  const visit = await patchRow('visits', v.id, (x) => ({
    ...x, substitution: { ...x.substitution, status: 'accepted', answeredAt: now }, practitionerId: to, status: 'assigned', field: null, money: moneyHeld(x, rates),
    activity: [...(x.activity ?? []), act('substitute-accepted', now, 'patient', { practitionerId: to }), act('assigned', now, 'patient', { auto: false, substitute: true, practitionerId: to })],
  }))
  await patchPlanSession(visit, (sx) => ({ ...sx, practitionerId: to, visitId: visit.id }))
  return { visit: clientVisit(visit), outcome: 'accepted' }
}, { module: 'home-care' })
