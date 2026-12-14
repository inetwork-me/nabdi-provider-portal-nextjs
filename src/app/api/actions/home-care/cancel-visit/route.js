import { actionRoute } from '@/lib/server/actions'
import { check, patchRow, shortText } from '@/lib/server/booking-actions'
import { act, clientVisit, findVisit, notifyPatient, patchPlanSession, profileChannels, readCtx } from '@/lib/server/homecare-actions'
import { moneyClosed, refundFor } from '@/lib/domain/homecare'

/**
 * POST { id, note? (≤ 200) } (flow dispatch) — Alert «ألغِ الزيارة» (map §7.4, lead rule). Awaiting / assigned /
 * on-the-way only (409 wrongStatus for in-session / done / cancelled / not-home). The practitioner becomes free; the
 * patient is told on her profile channels (outbox visit-cancelled); prepaid online → full automatic refund
 * (provider-caused); a pending substitute request is withdrawn; the linked plan session is cancelled.
 * → { visit, refund | null, channels }
 */
export const POST = actionRoute('dispatch', async ({ body, s, now, branchIds, user, access }) => {
  check(shortText(body.note, 200))
  const v = await findVisit(body.id, { s, branchIds, access })
  check(['awaiting-assignment', 'assigned', 'on-the-way'].includes(v.status), 'wrongStatus')
  const ctx = await readCtx()
  const patient = ctx.patients.find((p) => p.id === v.patientId)
  const refund = refundFor(v, 'provider-caused', now)
  const visit = await patchRow('visits', v.id, (x) => ({
    ...x, status: 'cancelled', cancelledAt: now, cancelledBy: user.id, cancelReason: 'provider', cancelNote: body.note ?? null, refund, money: moneyClosed(x),
    substitution: x.substitution?.status === 'pending' ? { ...x.substitution, status: 'withdrawn', answeredAt: now } : x.substitution,
    activity: [...(x.activity ?? []), act('cancelled', now, user.id, { refundHalalas: refund?.amountHalalas ?? 0 })],
  }))
  await patchPlanSession(visit, (sx) => ({ ...sx, status: 'cancelled' }))
  const channels = await notifyPatient('visit-cancelled', v.patientId, profileChannels(patient), { at: now, ref: v.id, refundHalalas: refund?.amountHalalas ?? 0 })
  return { visit: clientVisit(visit), refund, channels }
}, { module: 'home-care' })
