import { actionRoute } from '@/lib/server/actions'
import { check, shortText } from '@/lib/server/booking-actions'
import { findVisit } from '@/lib/server/homecare-actions'
import { cancelVisitWith } from '@/lib/server/time-offer-actions'
import { DESTINATIONS, VISIT_REASONS } from '@/lib/domain/time-offer'

/**
 * POST { id, reason?, note? (≤ 300), refundDestination? } (flow dispatch) — v1.3 Cancel with options (B 2090:19869 …).
 * Awaiting / assigned / on-the-way, or waiting for the patient («ألغِ الحين»: the offer closes, holds released); 409
 * wrongStatus for in-session / done / cancelled / not-home. The practitioner and the vehicle become free; the patient is
 * told on her channels (outbox visit-cancelled, one row per channel); prepaid online → full refund to `refundDestination`
 * ('wallet' right away · 'original' card 5 to 14 working days / Tamara instalments cancelled; none given = the automatic
 * Wave 5 refund); a pending substitute request is withdrawn; the linked plan session is cancelled.
 * → { visit, refund | null, money, channels, toast }
 */
export const POST = actionRoute('dispatch', async ({ body, s, now, branchIds, user, access }) => {
  check(shortText(body.note, 300))
  check(body.reason == null || VISIT_REASONS.includes(body.reason))
  check(body.refundDestination == null || DESTINATIONS.includes(body.refundDestination))
  const v = await findVisit(body.id, { s, branchIds, access })
  check(['awaiting-assignment', 'assigned', 'on-the-way', 'awaiting-patient'].includes(v.status), 'wrongStatus')
  return cancelVisitWith(v, { now, by: user.id, reason: body.reason ?? null, note: body.note ?? null, destination: body.refundDestination ?? null })
}) // Q3: finishing action, not module-gated (scope checked in the handler)
