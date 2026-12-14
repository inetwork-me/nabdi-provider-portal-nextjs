import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { act, findPlan, notifyPatient, planLog, profileChannels, readCtx } from '@/lib/server/homecare-actions'

const isNote = (v) => v == null || (typeof v === 'string' && v.trim().length <= 200) || (v && typeof v === 'object' && ['ar', 'en'].every((k) => typeof v[k] === 'string' && v[k].length <= 200))

/**
 * POST { id, note? } (flow care-plans) — Alert «وقّف الخطة». Active plans only (409 wrongStatus). Upcoming sessions go
 * on hold; a not-started visit of a held session (awaiting / assigned) is cancelled without refund (the plan money stays
 * held). Done sessions aren't affected. Outbox plan-paused. → { plan, cancelledVisits: [ids] }
 */
export const POST = actionRoute('care-plans', async ({ body, s, now, branchIds, user }) => {
  check(isNote(body.note))
  const p = await findPlan(body.id, { s, branchIds })
  check(p.status === 'active', 'wrongStatus')
  const ctx = await readCtx()
  const cancelledVisits = []
  for (const sx of (p.sessions ?? []).filter((x) => x.status === 'scheduled' && x.visitId)) {
    const v = ctx.visits.find((x) => x.id === sx.visitId)
    if (v && ['awaiting-assignment', 'assigned'].includes(v.status)) {
      await patchRow('visits', v.id, (x) => ({ ...x, status: 'cancelled', cancelledAt: now, cancelledBy: user.id, cancelReason: 'plan-paused', refund: null, activity: [...(x.activity ?? []), act('cancelled', now, user.id, { reason: 'plan-paused' })] }))
      cancelledVisits.push(v.id)
    }
  }
  const note = typeof body.note === 'string' ? body.note.trim() || null : (body.note ?? null)
  const plan = await patchRow('carePlans', p.id, (x) => ({
    ...x, status: 'paused', pausedAt: now, pauseNote: note, updatedAt: now,
    sessions: (x.sessions ?? []).map((sx) => (sx.status === 'scheduled' ? { ...sx, status: 'on-hold', visitId: cancelledVisits.includes(sx.visitId) ? null : sx.visitId } : sx)),
    log: [...(x.log ?? []), planLog('paused', now, user.id)],
  }))
  await notifyPatient('plan-paused', p.patientId, profileChannels(ctx.patients.find((x) => x.id === p.patientId)), { at: now, ref: p.id })
  return { plan, cancelledVisits }
}, { module: 'home-care' })
