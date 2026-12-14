import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { findReview, replyText, tellReplied } from '@/lib/server/review-actions'
import { reviewById } from '@/lib/server/reviews'
import { replyIsLate, statusOf } from '@/lib/domain/reviews'

/**
 * POST { id, text, notify = true } (flow reply-review; admin, doctor own) — Reply dialog «انشر الرد» (map §7.6).
 * 1–1000 chars (422 textRequired / tooLong), no phone / e-mail / national id (422 personalData); 409 alreadyReplied ·
 * hidden; 403 notOwn (doctor). Allowed after the 48 h window too. notify → Nabdi app notice (D19, app only).
 * → { review, notified }
 */
export const POST = actionRoute('reply-review', async ({ body, s, now, branchIds, user, access }) => {
  const r = await findReview(body.id, { branchIds, user, access })
  check(!r.hidden, 'hidden')
  check(!r.reply, 'alreadyReplied')
  const text = replyText(body.text)
  const notify = body.notify !== false
  const review = await patchRow('reviews', r.id, (x) => {
    // Review Q3: a reply after the 48 h window is still allowed, marked late (counted in the reply rate).
    const next = { ...x, reply: { text, by: user.id, at: now, editedAt: null, notify, late: replyIsLate(x, now) } }
    return { ...next, status: statusOf(next) }
  })
  const notified = notify ? await tellReplied(review, now) : []
  // Review S5: the same cleaned shape the page reads (no patient id / payment id).
  return { review: await reviewById(s, review.id), notified }
}, { module: 'reviews', need: 'write' })
