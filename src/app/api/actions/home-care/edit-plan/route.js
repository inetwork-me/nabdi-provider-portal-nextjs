import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { ActionError } from '@/lib/server/http'
import { findPlan, goalsOf, notifyPatient, planFields, planLog, readCtx, syncPlanVisits } from '@/lib/server/homecare-actions'
import { lockedSessions, planTotal, rebuildSessions } from '@/lib/domain/homecare'

/**
 * POST { id, type?, sessionsTotal, frequency, practitionerId, startDate, priceHalalas, goals?, time? } (flow care-plans)
 * — Sheet «احفظ التعديل» (map §7.8). Done / in-session / missed sessions are locked (date, practitioner, price);
 * sessionsTotal can't go below them (422 doneLocked { min }); the patient is read-only (a different patientId → 400).
 * A new start date must be ≥ today (422 pastDate; the unchanged original start is fine). Upcoming sessions follow the
 * edit (same rhythm and start → dates kept). A paused plan keeps its upcoming sessions on hold. Done plans: 409
 * wrongStatus. Total up → outbox payment-request for the difference (extra sessions at the plan's per-session price);
 * total down → the difference is refunded when paid. The session visits follow (S6, syncPlanVisits): open visits are
 * re-dated / re-priced / re-assigned, new sessions get visits, dropped ones are cancelled ('plan-edited'). Outbox
 * plan-updated (one message). → { plan, deltaHalalas, visits: { created, updated, cancelled } }
 */
export const POST = actionRoute('care-plans', async ({ body, s, now, branchIds, user }) => {
  const p = await findPlan(body.id, { s, branchIds })
  check(p.status !== 'done', 'wrongStatus')
  check(body.patientId == null || body.patientId === p.patientId)
  const ctx = await readCtx()
  const ids = branchIds // Q3: an open plan keeps running (and editable) after Home care is switched off
  const today = now.slice(0, 10)
  const f = planFields(body, { practitioners: ctx.practitioners.filter((x) => ids.includes(x.branchId)), today, edit: p })
  const min = lockedSessions(p).length
  if (f.sessionsTotal < min) throw new ActionError('doneLocked', 422, { min })
  const rebuilt = rebuildSessions(p, { ...f, practitionerId: f.practitioner.id, today })
    .map((x) => (p.status === 'paused' && x.status === 'scheduled' && !x.visitId ? { ...x, status: 'on-hold' } : x))
  // Wave 5 review S3: sessions ADDED to a paid plan are not paid yet (their money is only requested): paid: false, so
  // their visits get no held payment row / invoice until the patient pays.
  const liveOf = (list) => list.filter((x) => x.status !== 'cancelled').length
  let added = p.payment?.paid ? Math.max(0, liveOf(rebuilt) - liveOf(p.sessions ?? [])) : 0
  const sessions = [...rebuilt].reverse().map((x) => {
    if (added > 0 && !x.visitId && ['scheduled', 'on-hold'].includes(x.status)) { added--; return { ...x, paid: false } }
    return x
  }).reverse()
  const goals = body.goals != null ? goalsOf(body.goals, p.goals ?? []) : p.goals
  const before = planTotal(p)
  const next = { ...p, type: f.type, serviceId: f.serviceId, frequency: f.frequency, sessionsTotal: f.sessionsTotal, priceHalalas: f.priceHalalas, startDate: f.startDate, time: f.time, practitionerId: f.practitioner.id, goals, sessions, updatedAt: now }
  const deltaHalalas = planTotal(next) - before
  const payment = { ...(p.payment ?? {}) }
  if (deltaHalalas > 0) payment.requestedHalalas = (payment.requestedHalalas ?? 0) + deltaHalalas
  if (deltaHalalas < 0 && payment.paid) payment.refundedHalalas = (payment.refundedHalalas ?? 0) - deltaHalalas
  await patchRow('carePlans', p.id, (x) => ({ ...next, payment, log: [...(x.log ?? []), planLog('edited', now, user.id, { deltaHalalas })] }))
  const sync = await syncPlanVisits(p.id, { now, by: user.id, cancelReason: 'plan-edited' })
  const patient = ctx.patients.find((x) => x.id === p.patientId) ?? { id: p.patientId }
  await notifyPatient('plan-updated', patient, { at: now, ref: p.id })
  if (deltaHalalas > 0) await notifyPatient('payment-request', patient, { at: now, ref: p.id, amountHalalas: deltaHalalas })
  return { plan: sync.plan, deltaHalalas, visits: { created: sync.created, updated: sync.updated, cancelled: sync.cancelled.map((c) => c.id) } }
}) // Q3: finishing action, not module-gated (scope checked in the handler)
