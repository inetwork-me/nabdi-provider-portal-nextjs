import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { findReview, replyText, tellReplied } from '@/lib/server/review-actions'
import { reviewById } from '@/lib/server/reviews'

/**
 * POST { id, text, notify? } (flow reply-review) — the Reply dialog prefilled («عدّل الرد»). 409 noReply; same text
 * rules as reply. editedAt = now; notify (default: the reply's own setting) re-sends the app notice. → { review, notified }
 */
export const POST = actionRoute('reply-review', async ({ body, s, now, branchIds, user, access }) => {
  const r = await findReview(body.id, { branchIds, user, access })
  check(!r.hidden, 'hidden') // review N10: a removed review takes no reply edits
  check(r.reply, 'noReply')
  const text = replyText(body.text)
  const notify = body.notify == null ? r.reply.notify !== false : body.notify !== false
  const review = await patchRow('reviews', r.id, (x) => ({ ...x, reply: { ...x.reply, text, editedAt: now, notify } }))
  const notified = body.notify === true ? await tellReplied(review, now) : []
  return { review: await reviewById(s, review.id), notified }
}, { module: 'reviews', need: 'write' })
