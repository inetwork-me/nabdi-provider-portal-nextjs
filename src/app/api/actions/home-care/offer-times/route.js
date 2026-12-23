import { actionRoute } from '@/lib/server/actions'
import { ActionError } from '@/lib/server/http'
import { findVisit } from '@/lib/server/homecare-actions'
import { offerVisitTimes, offerVisitCheck } from '@/lib/server/time-offer-actions'

/**
 * POST { id, times: [{ date, time, practitionerId, vehicleCode }] (1–3), note?, reason?, reasonNote?, refundDestination? }
 * (flow offer-time-visit, v1.3 Suggest B 2091:20195): each option must still be covered or late by that practitioner +
 * vehicle (409 slotTaken { taken: [index] }, B 2091:20451); 409 tooLate when the visit is on the way / < 2 h away.
 * POST { id, check: true } → { options (≤ 4, best first), checked, money, block, deadline, channels } (no write).
 * → { visit, channels, toast: 'sent', deadline }
 */
export const POST = actionRoute('offer-time-visit', async ({ body, s, now, branchIds, access }) => {
  const v = await findVisit(body.id, { s, branchIds, access })
  if (body.check) return offerVisitCheck(v, { now })
  // A new suggestion is not a finishing action (review S10): refused when Home care is off or closing at the branch.
  // Withdraw / cancel / the patient's answer stay open so an existing offer still finishes.
  const closing = (s.closingBranches?.['home-care'] ?? []).some((b) => b.id === v.branchId)
  if (closing || (s.hiddenModules ?? []).includes('home-care')) throw new ActionError('forbidden', 403)
  return offerVisitTimes(v, body, { now, user: s.user })
})
