import { reviewById } from '@/lib/server/reviews'
import { actionRoute } from '@/lib/server/actions'
import { check, findScoped, patchRow } from '@/lib/server/booking-actions'
import { openReport, statusOf } from '@/lib/domain/reviews'

/**
 * POST { id } (flow report-review; admin) — «اسحب البلاغ», only while under review (409 notUnderReview). The report is
 * kept as withdrawn (history) and no longer counts; the review is awaiting a reply again when it has none. → { review }
 */
export const POST = actionRoute('report-review', async ({ body, s, now, branchIds }) => {
  const r = await findScoped('reviews', body.id, branchIds)
  check(openReport(r), 'notUnderReview')
  const review = await patchRow('reviews', r.id, (x) => {
    const next = { ...x, report: { ...x.report, status: 'withdrawn', decidedAt: now } }
    return { ...next, status: statusOf(next) }
  })
  return { review: await reviewById(s, review.id) }
}, { module: 'reviews' })
