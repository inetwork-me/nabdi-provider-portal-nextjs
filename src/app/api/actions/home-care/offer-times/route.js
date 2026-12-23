import { actionRoute } from '@/lib/server/actions'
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
  return offerVisitTimes(v, body, { now, user: s.user })
}) // finishing action, not module-gated (an open offer still finishes when Home care closes at the branch)
