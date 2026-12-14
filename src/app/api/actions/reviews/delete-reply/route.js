import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { findReview } from '@/lib/server/review-actions'
import { reviewById } from '@/lib/server/reviews'
import { statusOf } from '@/lib/domain/reviews'

/**
 * POST { id } (flow reply-review) — Alert «احذف الرد». 409 noReply. The review is awaiting a reply again (the 48 h
 * window is NOT restarted). The review itself can never be deleted. → { review }
 */
export const POST = actionRoute('reply-review', async ({ body, s, branchIds, user, access }) => {
  const r = await findReview(body.id, { branchIds, user, access })
  check(r.reply, 'noReply')
  const review = await patchRow('reviews', r.id, (x) => {
    const next = { ...x, reply: null }
    return { ...next, status: statusOf(next) }
  })
  return { review: await reviewById(s, review.id) }
}, { module: 'reviews', need: 'write' })
