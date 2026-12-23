import { actionRoute, devOnly } from '@/lib/server/actions'
import { ActionError } from '@/lib/server/http'
import { can } from '@/lib/domain/roles'
import { answerOffer } from '@/lib/server/time-offer-actions'

/**
 * POST { offerId, answer: 0 | 1 | 2 | 'decline' | 'expire' } (v1.3 §9.4): the patient's answer to a suggestion. Today only
 * the demo «جرّب رد المريض» controls call it (dev + Pages); the Nabdi app / the link page (nabdi.sa/r/…) will later.
 * 'expire' runs the expiry job for this offer, stamped now. 409 offerClosed · 409 slotTaken. Demo: only a role that can
 * suggest (offer-time-booking / offer-time-visit) may play the patient (review S7), else 403.
 * → { kind: 'booking' | 'visit', booking | visit, toast: 'accepted' | 'declined' | 'expired', money? }
 */
export const POST = actionRoute(null, async ({ body, now, s }) => {
  devOnly()
  if (!can(s.role, 'offer-time-booking') && !can(s.role, 'offer-time-visit')) throw new ActionError('forbidden', 403)
  return answerOffer(body.offerId, body.answer, { now })
})
