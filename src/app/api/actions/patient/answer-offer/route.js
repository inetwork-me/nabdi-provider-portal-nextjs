import { actionRoute, devOnly } from '@/lib/server/actions'
import { answerOffer } from '@/lib/server/time-offer-actions'

/**
 * POST { offerId, answer: 0 | 1 | 2 | 'decline' | 'expire' } (v1.3 §9.4): the patient's answer to a suggestion. Today only
 * the demo «جرّب رد المريض» controls call it (dev + Pages); the Nabdi app / the link page (nabdi.sa/r/…) will later.
 * 'expire' runs the expiry job for this offer, stamped at its deadline. 409 offerClosed · 409 slotTaken.
 * → { kind: 'booking' | 'visit', booking | visit, toast: 'accepted' | 'declined' | 'expired', money? }
 */
export const POST = actionRoute(null, async ({ body, now }) => {
  devOnly()
  return answerOffer(body.offerId, body.answer, { now })
})
