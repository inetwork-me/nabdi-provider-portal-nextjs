import { awaitingReply, isOwnReview } from './reviews'

/**
 * Sidebar count badges (Badge primary soft; solid on the active item). Figma: Bookings 4 · Home care 3 · Reviews 2 ·
 * Notifications 5. Each count is computed from its module collection once that module's wave seeds it; until then
 * the seeded `settings.demoCounts` stands in (Wave 1 only). Hidden modules get no count. readCollection is injected
 * so this stays testable.
 *
 *   bookings       new Nabdi requests awaiting a reply (status 'awaiting-reply') in the branch
 *   home-care      today's visits awaiting assignment in the branch (`today` = the session's demo date; Wave 4). Only for
 *                  roles that dispatch (`homeCare.show`, N10); with «كل الفروع» only branches where Home care is on
 *                  (`homeCare.branchIds`, S5).
 *   reviews        reviews awaiting a reply (Wave 5: reviews.awaitingReply — no reply, not hidden by Nabdi, no live report)
 *                  in the branch; a doctor (reply-review 'own') counts only their own (`reviewsOwnUserId`)
 *   notifications  unread notifications for THIS user (Wave 6 Q40 / Q41): `notificationUnread(row)` = visible to the user and
 *                  not in its readBy (built by the session); without it, rows with `read: false`
 */
export async function shellCounts({ readCollection, hiddenModules = [], branchId, today = null, fallback = {}, homeCare = { show: true, branchIds: null }, reviewsOwnUserId = null, notificationUnread = null }) {
  const hidden = new Set(hiddenModules)
  const safe = async (name) => {
    try {
      const r = await readCollection(name)
      return Array.isArray(r) && r.length ? r : null
    } catch {
      return null
    }
  }
  const inBranch = (r) => !branchId || !r.branchId || r.branchId === branchId
  const [requests, visits, reviews, notes] = await Promise.all([safe('requests'), safe('visits'), safe('reviews'), safe('notifications')])
  const practitioners = reviewsOwnUserId ? ((await safe('practitioners')) ?? []) : []
  const ownOk = (r) => !reviewsOwnUserId || isOwnReview(r, { id: reviewsOwnUserId }, practitioners)
  const counts = {
    bookings: requests ? requests.filter((r) => r.status === 'awaiting-reply' && inBranch(r)).length : fallback.bookings,
    'home-care': !homeCare.show ? 0 : visits
      ? visits.filter((v) => v.status === 'awaiting-assignment' && inBranch(v) && (!homeCare.branchIds || homeCare.branchIds.includes(v.branchId)) && (!today || v.date === today)).length
      : fallback['home-care'],
    reviews: reviews ? reviews.filter((r) => awaitingReply(r) && inBranch(r) && ownOk(r)).length : fallback.reviews,
    notifications: notes ? notes.filter(notificationUnread ?? ((n) => !n.read)).length : fallback.notifications,
  }
  for (const k of Object.keys(counts)) if (hidden.has(k) || !counts[k]) delete counts[k]
  return counts
}
