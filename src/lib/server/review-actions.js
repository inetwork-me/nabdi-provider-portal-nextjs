import 'server-only'
import { readCollection } from './store'
import { check, findScoped } from './booking-actions'
import { outbox } from './schedule-actions'
import { canReply, replyError } from '@/lib/domain/reviews'

/**
 * Shared plumbing of POST /api/actions/reviews/<name> (Wave 5). Call inside an actionRoute handler (store lock held).
 * Doctors (reply-review 'own') act on their own reviews only (403 notOwn); hidden reviews take no reply (409 hidden).
 */
export async function findReview(id, { branchIds, user, access: a }) {
  const r = await findScoped('reviews', id, branchIds)
  if (a !== 'full') {
    const practitioners = await readCollection('practitioners')
    check(!r.hidden, 'notFound') // a doctor never sees a hidden review
    check(canReply(a, user, r, practitioners), 'notOwn')
  }
  return r
}
/** Reply text → trimmed text; 422 textRequired / tooLong / personalData. */
export function replyText(text) {
  const err = replyError(text)
  if (err) check(false, err)
  return String(text).trim()
}
/** App notice to the patient that the provider replied (D19: app only, it is not a document). */
export async function tellReplied(review, now) {
  if (!review.patientId) return []
  await outbox([{ at: now, kind: 'review-reply-notify', ref: review.id, to: { patientId: review.patientId }, channels: ['app'] }])
  return ['app']
}
