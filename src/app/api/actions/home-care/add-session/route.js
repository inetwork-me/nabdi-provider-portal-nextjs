import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { ActionError } from '@/lib/server/http'
import { readCollection } from '@/lib/server/store'
import { assertHomeCareOn, findPlan, isDate, isTime30, notifyPatient, planLog, sessionBlock, syncPlanVisits } from '@/lib/server/homecare-actions'

/**
 * POST { id, date (≥ today), time (30-min steps), practitionerId? (default the plan's) } (flow care-plans) — Dialog
 * «أضف الجلسة». Active plans only (409 wrongStatus for paused / done). Numbered next (13), priced at the plan's
 * per-session price; an extra session is billed on its own (paid: false → outbox payment-request) and joins the weekly
 * settlement when done (lead rule). 422 pastDate · 409 unavailable { reason } (leave, paused, licence, service).
 * A time already past today is 422 pastDate too (N8). The session becomes a visit (S6, syncPlanVisits; unpaid until the
 * payment request is paid). Outbox session-added + payment-request. → { plan, session, visitId }
 */
export const POST = actionRoute('care-plans', async ({ body, s, now, branchIds, user }) => {
  const p = await findPlan(body.id, { s, branchIds })
  assertHomeCareOn(s, p.branchId) // Q3: no new sessions in a branch with Home care off
  check(p.status === 'active', 'wrongStatus')
  check(isDate(body.date) && isTime30(body.time))
  check(body.date > now.slice(0, 10) || (body.date === now.slice(0, 10) && body.time > now.slice(11, 16)), 'pastDate')
  const practitioners = await readCollection('practitioners')
  const prac = practitioners.find((x) => x.id === (body.practitionerId ?? p.practitionerId) && x.branchId === p.branchId)
  check(prac, 'notFound')
  const reason = sessionBlock(prac, p, body.date)
  if (reason) throw new ActionError('unavailable', 409, { reason, practitionerId: prac.id })
  const no = (p.sessions ?? []).reduce((m, x) => Math.max(m, x.no), 0) + 1
  const session = { no, date: body.date, time: body.time, practitionerId: prac.id, status: 'scheduled', confirmedAt: null, caption: null, visitId: null, priceHalalas: p.priceHalalas, paid: false, extra: true }
  await patchRow('carePlans', p.id, (x) => ({
    ...x, sessions: [...(x.sessions ?? []), session], sessionsTotal: (x.sessionsTotal ?? 0) + 1, updatedAt: now,
    payment: { ...(x.payment ?? {}), requestedHalalas: (x.payment?.requestedHalalas ?? 0) + p.priceHalalas },
    log: [...(x.log ?? []), planLog('session-added', now, user.id, { no })],
  }))
  const sync = await syncPlanVisits(p.id, { now, by: user.id })
  const added = sync.plan.sessions.find((x) => x.no === no) ?? session
  const patient = (await readCollection('patients')).find((x) => x.id === p.patientId) ?? { id: p.patientId }
  await notifyPatient('session-added', patient, { at: now, ref: p.id, no, date: body.date, time: body.time })
  await notifyPatient('payment-request', patient, { at: now, ref: p.id, amountHalalas: p.priceHalalas, sessionNo: no })
  return { plan: sync.plan, session: added, visitId: added.visitId ?? null }
}, { module: 'home-care' })
