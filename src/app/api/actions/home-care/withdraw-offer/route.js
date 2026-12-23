import { actionRoute } from '@/lib/server/actions'
import { findVisit } from '@/lib/server/homecare-actions'
import { withdrawVisitOffer } from '@/lib/server/time-offer-actions'

/** POST { id } (v1.3 «اسحب الاقتراح», B 2090:20667): the visit is back as it was; holds released; the patient is told. */
export const POST = actionRoute('offer-time-visit', async ({ body, s, now, branchIds, access }) => {
  const v = await findVisit(body.id, { s, branchIds, access })
  return withdrawVisitOffer(v, { now, user: s.user })
})
