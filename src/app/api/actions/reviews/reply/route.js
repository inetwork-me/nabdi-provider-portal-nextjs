import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { findReview, replyText, tellReplied } from '@/lib/server/review-actions'
import { statusOf } from '@/lib/domain/reviews'

/**
 * POST { id, text, notify = true } (flow reply-review; admin, doctor own) — Reply dialog «انشر الرد» (map §7.6).
 * 1–1000 chars (422 textRequired / tooLong), no phone / e-mail / national id (422 personalData); 409 alreadyReplied ·
 * hidden; 403 notOwn (doctor). Allowed after the 48 h window too. notify → Nabdi app notice (D19, app only).
 * → { review, notified }
 */
export const POST = actionRoute('reply-review', async ({ body, now, branchIds, user, access }) => {
  const r = await findReview(body.id, { branchIds, user, access })
  check(!r.hidden, 'hidden')
  check(!r.reply, 'alreadyReplied')
  const text = replyText(body.text)
  const notify = body.notify !== false
  const review = await patchRow('reviews', r.id, (x) => {
    const next = { ...x, reply: { text, by: user.id, at: now, editedAt: null, notify } }
    return { ...next, status: statusOf(next) }
  })
  const notified = notify ? await tellReplied(review, now) : []
  return { review, notified }
}, { module: 'reviews', need: 'write' })
