import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { findPlan, notifyPatient, planLog, readCtx, syncPlanVisits } from '@/lib/server/homecare-actions'

const isNote = (v) => v == null || (typeof v === 'string' && v.trim().length <= 200) || (v && typeof v === 'object' && ['ar', 'en'].every((k) => typeof v[k] === 'string' && v[k].length <= 200))
const STARTED = ['on-the-way', 'in-session', 'done', 'not-home']

/**
 * POST { id, note? } (flow care-plans) — Alert «وقّف الخطة». Active plans only (409 wrongStatus). (S1)
 * Upcoming sessions go on hold, EXCEPT a session whose visit has already started (on the way / in session): it carries
 * on as scheduled. The not-started visits of the held sessions (awaiting / assigned) are cancelled (cancelReason
 * 'plan-paused'): held money released like cancel-visit — prepaid → automatic refund (visit.refund, money 'refunded'),
 * else money 'none'; a pending substitute request is withdrawn. plan.payment.refundedHalalas adds the refunds. The
 * patient is told ONCE (outbox plan-paused { cancelledVisits, refundHalalas }). Done sessions aren't affected.
 * Resume re-creates the visits (resume-plan). → { plan, cancelledVisits: [ids], refundHalalas }
 */
export const POST = actionRoute('care-plans', async ({ body, s, now, branchIds, user }) => {
  check(isNote(body.note))
  const p = await findPlan(body.id, { s, branchIds })
  check(p.status === 'active', 'wrongStatus')
  const ctx = await readCtx()
  const started = (sx) => {
    const v = sx.visitId ? ctx.visits.find((x) => x.id === sx.visitId) : null
    return Boolean(v && STARTED.includes(v.status))
  }
  const note = typeof body.note === 'string' ? body.note.trim() || null : (body.note ?? null)
  await patchRow('carePlans', p.id, (x) => ({
    ...x, status: 'paused', pausedAt: now, pauseNote: note, updatedAt: now,
    sessions: (x.sessions ?? []).map((sx) => (sx.status === 'scheduled' && !started(sx) ? { ...sx, status: 'on-hold' } : sx)),
    log: [...(x.log ?? []), planLog('paused', now, user.id)],
  }))
  // Sync: a paused plan keeps no open visit → the held sessions' visits are cancelled (refund when prepaid).
  const sync = await syncPlanVisits(p.id, { now, by: user.id, cancelReason: 'plan-paused' })
  const refundHalalas = sync.cancelled.reduce((n, c) => n + c.refundHalalas, 0)
  const plan = await patchRow('carePlans', p.id, (x) => ({
    ...x,
    sessions: (x.sessions ?? []).map((sx) => (sx.status === 'on-hold' ? { ...sx, visitId: null } : sx)),
    payment: refundHalalas ? { ...(x.payment ?? {}), refundedHalalas: (x.payment?.refundedHalalas ?? 0) + refundHalalas } : x.payment,
  }))
  const cancelledVisits = sync.cancelled.map((c) => c.id)
  await notifyPatient('plan-paused', ctx.patients.find((x) => x.id === p.patientId) ?? { id: p.patientId }, { at: now, ref: p.id, cancelledVisits, refundHalalas })
  return { plan, cancelledVisits, refundHalalas }
}) // Q3: finishing action, not module-gated (scope checked in the handler)
