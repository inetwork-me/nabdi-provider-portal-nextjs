import { actionRoute } from '@/lib/server/actions'
import { check, insertRow } from '@/lib/server/booking-actions'
import { goalsOf, homeCareBranchIds, notifyPatient, planFields, planLog, profileChannels, readCtx } from '@/lib/server/homecare-actions'
import { nextPlanNo, planTotal, rebuildSessions } from '@/lib/domain/homecare'

const isTitle = (v) => v == null || (typeof v === 'string' && v.trim().length <= 120) || (v && typeof v === 'object' && ['ar', 'en'].every((k) => typeof v[k] === 'string' && v[k].length <= 120))

/**
 * POST { patientId, type, sessionsTotal (1–60), frequency, practitionerId, startDate (≥ today), priceHalalas (incl. VAT),
 *        goals[] (strings or {ar,en}), time? ('09:30' default, 30-min steps), title? } (flow care-plans) — Sheet «احفظ الخطة».
 * Sessions are generated from the start date and frequency (sessionDates). The practitioner must deliver the plan's
 * service (409 unavailable { reason }). The plan waits for the patient's payment on Nabdi (payment.paid false,
 * requestedHalalas = total); each session's amount is released after its code. Outbox plan-created on the patient's
 * profile channels. Errors: 404 notFound (patient / practitioner) · 422 pastDate · 400 invalidBody. → { plan }
 */
export const POST = actionRoute('care-plans', async ({ body, s, now, branchIds, user }) => {
  const ctx = await readCtx()
  const ids = homeCareBranchIds(s, branchIds)
  const patient = ctx.patients.find((p) => p.id === body.patientId)
  check(patient, 'notFound')
  check(isTitle(body.title))
  const today = now.slice(0, 10)
  const f = planFields(body, { practitioners: ctx.practitioners.filter((p) => ids.includes(p.branchId)), today })
  const goals = goalsOf(body.goals ?? [])
  const sessions = rebuildSessions({ sessions: [] }, { ...f, practitionerId: f.practitioner.id, today })
  const row = {
    id: nextPlanNo(ctx.plans), branchId: f.practitioner.branchId, patientId: patient.id, practitionerId: f.practitioner.id, type: f.type, serviceId: f.serviceId,
    title: body.title ?? null, frequency: f.frequency, sessionsTotal: f.sessionsTotal, priceHalalas: f.priceHalalas, startDate: f.startDate, time: f.time,
    status: 'active', pausedAt: null, pauseNote: null, finishedAt: null, goals, referrer: null, surgery: null,
    payment: { paid: false, channel: 'nabdi', payment: 'online', releasedPerSession: true, paidHalalas: 0, requestedHalalas: 0 },
    sessions, createdAt: now, createdBy: user.id, updatedAt: now, log: [planLog('created', now, user.id)],
  }
  row.payment.requestedHalalas = planTotal(row)
  await insertRow('carePlans', row)
  await notifyPatient('plan-created', patient.id, profileChannels(patient), { at: now, ref: row.id, sessions: sessions.length, totalHalalas: row.payment.requestedHalalas })
  return { plan: row }
}, { module: 'home-care' })
