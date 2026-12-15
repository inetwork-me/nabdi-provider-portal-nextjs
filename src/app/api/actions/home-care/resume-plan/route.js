import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { readCollection } from '@/lib/server/store'
import { findPlan, notifyPatient, planLog, resumeSessions, syncPlanVisits } from '@/lib/server/homecare-actions'
import { addDays } from '@/lib/dates'

/**
 * POST { id } (flow care-plans) — «رجّع الخطة» (builder copy; not drawn). Paused plans only (409 wrongStatus). The
 * on-hold sessions are scheduled again from tomorrow with the plan's frequency, and each gets its visit again (S1/S6:
 * syncPlanVisits — assigned to the session practitioner when free, else awaiting assignment). The visits cancelled at
 * pause were refunded, so the re-created ones are unpaid: outbox payment-request for their total. Outbox plan-resumed
 * (one message). → { plan, createdVisits: [ids], requestedHalalas }
 */
export const POST = actionRoute('care-plans', async ({ body, s, now, branchIds, user }) => {
  const p = await findPlan(body.id, { s, branchIds })
  check(p.status === 'paused', 'wrongStatus')
  const from = addDays(now.slice(0, 10), 1)
  const refunded = (p.payment?.refundedHalalas ?? 0) > 0
  await patchRow('carePlans', p.id, (x) => ({
    ...x, status: 'active', pausedAt: null, pauseNote: null, updatedAt: now,
    sessions: resumeSessions(x, from).map((sx) => (refunded && sx.status === 'scheduled' && !sx.visitId ? { ...sx, paid: false } : sx)),
    log: [...(x.log ?? []), planLog('resumed', now, user.id)],
  }))
  const sync = await syncPlanVisits(p.id, { now, by: user.id })
  const visits = await readCollection('visits')
  const requestedHalalas = visits.filter((v) => sync.created.includes(v.id) && !v.paid).reduce((n, v) => n + v.priceHalalas, 0)
  const plan = requestedHalalas
    ? await patchRow('carePlans', p.id, (x) => ({ ...x, payment: { ...(x.payment ?? {}), requestedHalalas: (x.payment?.requestedHalalas ?? 0) + requestedHalalas } }))
    : sync.plan
  const patient = (await readCollection('patients')).find((x) => x.id === p.patientId) ?? { id: p.patientId }
  await notifyPatient('plan-resumed', patient, { at: now, ref: p.id, visits: sync.created.length })
  if (requestedHalalas) await notifyPatient('payment-request', patient, { at: now, ref: p.id, amountHalalas: requestedHalalas })
  return { plan, createdVisits: sync.created, requestedHalalas }
}) // Q3: finishing action, not module-gated (scope checked in the handler)
