import { reviewById } from '@/lib/server/reviews'
import { actionRoute } from '@/lib/server/actions'
import { check, findScoped, patchRow, shortText } from '@/lib/server/booking-actions'
import { outbox } from '@/lib/server/schedule-actions'
import { addWorkingDays } from '@/lib/domain/availability'
import { REPORT_DETAILS_MAX, REPORT_REASONS, hasReport, statusOf } from '@/lib/domain/reviews'

/**
 * POST { id, reason, details? } (flow report-review; admin) — Report dialog «بلّغ نبضي» (map §7.6). reason ∈ offensive ·
 * not-real · personal · spam · other; other needs details 1–500 (422 detailsRequired). One live report per review
 * (409 alreadyReported); a hidden review can't be reported (409 hidden). The review stays visible while under review;
 * Nabdi decides within 2 working days (dueAt). Outbox review-report (to Nabdi). → { review }
 */
export const POST = actionRoute('report-review', async ({ body, s, now, branchIds, user }) => {
  const r = await findScoped('reviews', body.id, branchIds)
  check(REPORT_REASONS.includes(body.reason), 'reasonRequired')
  check(shortText(body.details, REPORT_DETAILS_MAX))
  if (body.reason === 'other') check(typeof body.details === 'string' && body.details.trim().length > 0, 'detailsRequired')
  check(!r.hidden, 'hidden')
  check(!hasReport(r), 'alreadyReported')
  const report = {
    reason: body.reason, details: body.details?.trim() || null, by: user.id, at: now, dueAt: `${addWorkingDays(now.slice(0, 10), 2)}${now.slice(10)}`,
    status: 'under-review', decidedAt: null, note: null,
  }
  const review = await patchRow('reviews', r.id, (x) => {
    const next = { ...x, report }
    return { ...next, status: statusOf(next) }
  })
  await outbox([{ at: now, kind: 'review-report', ref: r.id, to: { nabdi: true }, reason: body.reason }])
  return { review: await reviewById(s, review.id) }
}, { module: 'reviews' })
