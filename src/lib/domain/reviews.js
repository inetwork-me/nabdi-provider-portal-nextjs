import { WINDOWS, reviewReplyHoursLeft } from './timers'

/**
 * Reviews (Wave 5, docs/WAVE5_MAP.md §5.7, §7.6; decisions in docs/WAVE5_PLUMBING.md). Pure.
 *
 * A review: { id RV-####, branchId, patientId|null, verified, source{kind,id}|null, doctorId|null, practitionerId|null,
 * serviceId, serviceLabel{ar,en}|null, unitLabel{ar,en}|null, rating 1–5, aspects{manner,cleanliness,punctuality,priceClarity},
 * text{ar,en}, createdAt, replyDueAt, status 'awaiting-reply'|'replied'|'reported', hidden, reply|null, report|null,
 * linkedRefundId, partialMask }.
 * `status` is kept in step by the actions (counts.js reads it); the display rules below are the source of truth.
 */

export const REPORT_REASONS = ['offensive', 'not-real', 'personal', 'spam', 'other']
export const REPORT_STATUSES = ['under-review', 'removed', 'declined', 'withdrawn']
/** Report badge (soft): under review → warning · removed → success · declined → secondary. Withdrawn shows nothing. */
export const REPORT_BADGE = {
  'under-review': { variant: 'warning', tone: 'soft' },
  removed: { variant: 'success', tone: 'soft' },
  declined: { variant: 'secondary', tone: 'soft' },
}
export const REVIEW_TABS = ['all', 'awaiting', 'reported']
export const RATING_FILTERS = ['all', '5', '4', '3', '2', '1']
export const SORTS = ['newest', 'oldest', 'lowest', 'highest']
export const REPLY_MAX = 1000
/** The character counter shows from this length on (map §7.6). */
export const REPLY_COUNTER_FROM = 900
export const REPORT_DETAILS_MAX = 500
/** Under this many hours left the countdown turns warning (not drawn; map §7.6). */
export const REPLY_URGENT_HOURS = 6
export const REVIEWS_PAGE_SIZE = 10
export const REPLY_WINDOW_HOURS = WINDOWS.reviewReplyHours
/** Mock public link (copy link). */
export const reviewLink = (id) => `https://nabdi.sa/r/${id}`

const ms = (t) => new Date(t).getTime()

/** Open report = under review. A withdrawn report is the same as none. */
export const openReport = (r) => r?.report?.status === 'under-review'
export const hasReport = (r) => !!r?.report && r.report.status !== 'withdrawn'

/** Awaiting a reply: no reply, not hidden, and no live report (a withdrawn one doesn't count). */
export const awaitingReply = (r) => !r.reply && !r.hidden && !hasReport(r)

/** The status the actions store (counts.js reads it). */
export function statusOf(r) {
  if (hasReport(r)) return 'reported'
  return r.reply ? 'replied' : 'awaiting-reply'
}

/** Hours left in the 48 h reply window (floor, ≥ 0). null when the review is not awaiting a reply. */
export const replyHoursLeft = (r, now) => (awaitingReply(r) ? reviewReplyHoursLeft(r.createdAt, now) : null)
/** Reply window passed (still allowed: chip «فاتت مهلة الرد»). */
export const replyOverdue = (r, now) => awaitingReply(r) && ms(now) >= ms(r.createdAt) + REPLY_WINDOW_HOURS * 3600000
/** 'normal' | 'urgent' (< 6 h) | 'overdue' | null */
export function replyWindowTone(r, now) {
  if (!awaitingReply(r)) return null
  if (replyOverdue(r, now)) return 'overdue'
  return replyHoursLeft(r, now) < REPLY_URGENT_HOURS ? 'urgent' : 'normal'
}

/**
 * Reviewer name (D21): first name + first letter of the family name (without «ال» / "Al-") + «.» → «سلمى ش.», "Salma S.".
 * No patient (anonymous Nabdi user) → null: the UI shows «مستخدم نبضي» with the profile-circle icon avatar.
 */
export function reviewerName(name) {
  const w = String(name ?? '').trim().split(/\s+/).filter(Boolean)
  if (!w.length) return null
  if (w.length === 1) return w[0]
  const last = w[w.length - 1].replace(/^ال/, '').replace(/^Al-/i, '')
  return `${w[0]} ${last[0]}.`
}
export function reviewerInitials(name) {
  const w = String(name ?? '').trim().split(/\s+/).filter(Boolean)
  if (!w.length) return ''
  const last = w[w.length - 1].replace(/^ال/, '').replace(/^Al-/i, '')
  return (w[0][0] + (w.length > 1 ? last[0] : '')).toUpperCase()
}

/** Doctor access 'own': the review is on this user's work (doctor, or the practitioner whose app user this is). */
export function isOwnReview(review, user, practitioners = []) {
  if (!user) return false
  if (review.doctorId && review.doctorId === user.id) return true
  if (review.practitionerId) return practitioners.some((p) => p.id === review.practitionerId && p.userId && p.userId === user.id)
  return false
}

/** Who may reply on this review: access 'full' → any; 'own' → own reviews only; never on a hidden review. */
export function canReply(accessLevel, user, review, practitioners = []) {
  if (review.hidden) return false
  if (accessLevel === 'full') return true
  if (accessLevel === 'own') return isOwnReview(review, user, practitioners)
  return false
}

/** Visible to the role: 'own' sees only own reviews and never hidden ones; 'full' sees everything in branch scope. */
export const visibleTo = (accessLevel, user, practitioners = []) => (r) =>
  accessLevel === 'own' ? isOwnReview(r, user, practitioners) && !r.hidden : accessLevel !== 'none'

/** Rows of a tab: all (hidden ones only on Reported) · awaiting · reported (any report except withdrawn). */
export function inTab(r, tab) {
  if (tab === 'awaiting') return awaitingReply(r)
  if (tab === 'reported') return hasReport(r)
  return !r.hidden
}

/** Text search on the review text (both languages), reply text, service label. */
export function matchesQuery(r, q, extra = '') {
  const needle = String(q ?? '').trim().toLowerCase()
  if (!needle) return true
  const hay = [r.text?.ar, r.text?.en, r.reply?.text?.ar, r.reply?.text?.en, typeof r.reply?.text === 'string' ? r.reply.text : '', r.serviceLabel?.ar, r.serviceLabel?.en, r.id, extra]
    .filter(Boolean).join(' ').toLowerCase()
  return hay.includes(needle)
}

export function sortReviews(rows, sort = 'newest') {
  const out = [...rows]
  const byTime = (a, b) => ms(b.createdAt) - ms(a.createdAt)
  if (sort === 'oldest') return out.sort((a, b) => -byTime(a, b))
  if (sort === 'lowest') return out.sort((a, b) => a.rating - b.rating || byTime(a, b))
  if (sort === 'highest') return out.sort((a, b) => b.rating - a.rating || byTime(a, b))
  return out.sort(byTime)
}

/** Average of a 1–5 distribution {5:n,…}, rounded to 1 decimal (D11: 1,284 → 4.6). → { avg, exact, count } */
export function ratingAverage(dist = {}) {
  let n = 0
  let sum = 0
  for (const k of [1, 2, 3, 4, 5]) { const c = Number(dist[k] ?? 0); n += c; sum += c * k }
  if (!n) return { avg: 0, exact: 0, count: 0 }
  return { avg: Math.round((sum / n) * 10) / 10, exact: sum / n, count: n }
}
/** Share of each star (percent, whole numbers), 5 → 1. */
export const ratingShares = (dist = {}) => {
  const { count } = ratingAverage(dist)
  return [5, 4, 3, 2, 1].map((stars) => ({ stars, count: Number(dist[stars] ?? 0), pct: count ? Math.round((Number(dist[stars] ?? 0) * 100) / count) : 0 }))
}

/**
 * Obvious personal data in a reply (map §7.6): a Saudi mobile / phone number, an email, a 10-digit national id / iqama.
 * Diagnosis words can't be detected: the guide covers them. → the matched kind or null.
 */
export function personalDataIn(text) {
  const s = String(text ?? '').replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(s)) return 'email'
  if (/(?:\+?966|0)\s?5\d(?:[\s-]?\d){7}/.test(s)) return 'phone'
  if (/(?<!\d)[12]\d{9}(?!\d)/.test(s)) return 'nationalId'
  return null
}

/** Reply text check → error key or null: textRequired · tooLong · personalData. */
export function replyError(text) {
  const t = String(text ?? '').trim()
  if (!t) return 'textRequired'
  if (t.length > REPLY_MAX) return 'tooLong'
  if (personalDataIn(t)) return 'personalData'
  return null
}

/** Live counts of the review list (computed from `reviews`, scoped): awaiting / under review / reported. */
export function reviewCounts(rows) {
  return {
    total: rows.filter((r) => !r.hidden).length,
    awaiting: rows.filter(awaitingReply).length,
    underReview: rows.filter(openReport).length,
    reported: rows.filter(hasReport).length,
  }
}
