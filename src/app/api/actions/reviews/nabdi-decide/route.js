import { reviewById } from '@/lib/server/reviews'
import { actionRoute, devOnly } from '@/lib/server/actions'
import { check, findScoped, patchRow, shortText } from '@/lib/server/booking-actions'
import { openReport, statusOf } from '@/lib/domain/reviews'

const NOTE = {
  removed: { ar: 'راجعنا البلاغ وشلنا التقييم لأنه يخالف سياسة التقييمات.', en: 'We reviewed the report and removed the review: it breaks the review policy.' },
  declined: { ar: 'راجعنا البلاغ والتقييم ما يخالف السياسة، فبيبقى ظاهر.', en: 'We reviewed the report; the review follows the policy, so it stays up.' },
}

/**
 * DEV ONLY (403 devOnly in production). POST { id, outcome: 'removed'|'declined', note? } (flow report-review) — Nabdi's
 * decision on an open report (409 notUnderReview). removed → the review is hidden (dimmed in Reported, gone from All
 * and the counts); declined → it stays, with Nabdi's note, and can be replied to. → { review }
 */
export const POST = actionRoute('report-review', async ({ body, s, now, branchIds }) => {
  devOnly()
  check(['removed', 'declined'].includes(body.outcome) && shortText(typeof body.note === 'string' ? body.note : null, 500))
  const r = await findScoped('reviews', body.id, branchIds)
  check(openReport(r), 'notUnderReview')
  const note = typeof body.note === 'string' && body.note.trim() ? { ar: body.note.trim(), en: body.note.trim() } : NOTE[body.outcome]
  const review = await patchRow('reviews', r.id, (x) => {
    const next = { ...x, hidden: body.outcome === 'removed', report: { ...x.report, status: body.outcome, decidedAt: now, note } }
    return { ...next, status: statusOf(next) }
  })
  return { review: await reviewById(s, review.id) }
}, { module: 'reviews' })
