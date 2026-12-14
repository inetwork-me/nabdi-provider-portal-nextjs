import { actionRoute, devOnly } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { act, clientVisit, findVisit } from '@/lib/server/homecare-actions'
import { moneyHeld } from '@/lib/domain/homecare'

/**
 * DEV ONLY (403 devOnly in production). POST { id, answer: 'accept'|'decline' } (flow substitute) — the patient's reply
 * to a substitute request, simulated (map §7.3). 409 notPending without a pending request.
 * accept → the visit moves to the substitute: practitionerId = to, status `assigned` (the new practitioner hasn't left
 * yet), field cleared; activity substitute-accepted + assigned { substitute: true }. decline → the original stays.
 * → { visit }
 */
export const POST = actionRoute('substitute', async ({ body, s, now, branchIds, access }) => {
  devOnly()
  check(['accept', 'decline'].includes(body.answer))
  const v = await findVisit(body.id, { s, branchIds, access })
  check(v.substitution?.status === 'pending', 'notPending')
  const accept = body.answer === 'accept'
  const visit = await patchRow('visits', v.id, (x) => {
    const sub = { ...x.substitution, status: accept ? 'accepted' : 'declined', answeredAt: now }
    if (!accept) return { ...x, substitution: sub, activity: [...(x.activity ?? []), act('substitute-declined', now, 'patient', { practitionerId: sub.to })] }
    return {
      ...x, substitution: sub, practitionerId: sub.to, status: 'assigned', field: null, money: moneyHeld(x),
      activity: [...(x.activity ?? []), act('substitute-accepted', now, 'patient', { practitionerId: sub.to }), act('assigned', now, 'patient', { auto: false, substitute: true, practitionerId: sub.to })],
    }
  })
  return { visit: clientVisit(visit) }
}, { module: 'home-care' })
