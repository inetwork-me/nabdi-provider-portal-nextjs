import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { readCollection } from '@/lib/server/store'
import { findPlan, notifyPatient, planLog, profileChannels, resumeSessions } from '@/lib/server/homecare-actions'
import { addDays } from '@/lib/dates'

/**
 * POST { id } (flow care-plans) — «رجّع الخطة» (builder copy; not drawn). Paused plans only (409 wrongStatus). The
 * on-hold sessions are scheduled again from tomorrow with the plan's frequency. Outbox plan-resumed. → { plan }
 */
export const POST = actionRoute('care-plans', async ({ body, s, now, branchIds, user }) => {
  const p = await findPlan(body.id, { s, branchIds })
  check(p.status === 'paused', 'wrongStatus')
  const from = addDays(now.slice(0, 10), 1)
  const plan = await patchRow('carePlans', p.id, (x) => ({
    ...x, status: 'active', pausedAt: null, pauseNote: null, updatedAt: now, sessions: resumeSessions(x, from),
    log: [...(x.log ?? []), planLog('resumed', now, user.id)],
  }))
  const patient = (await readCollection('patients')).find((x) => x.id === p.patientId)
  await notifyPatient('plan-resumed', p.patientId, profileChannels(patient), { at: now, ref: p.id })
  return { plan }
}, { module: 'home-care' })
