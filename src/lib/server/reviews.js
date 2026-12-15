import 'server-only'
import { readCollection } from './store'
import { nowFor } from './clock'
import { refuseTo, refuseToDashboard, scopeIds } from './bookings'
import { access } from '@/lib/domain/roles'
import {
  RATING_FILTERS, REVIEWS_PAGE_SIZE, SORTS, awaitingReply, canReply, hasReport, inTab, isOwnReview, matchesQuery, openReport,
  ratingAverage, ratingShares, replyHoursLeft, replyIsLate, replyOverdue, replyStats, replyWindowTone, reviewCounts, reviewLink,
  reviewerInitials, reviewerName, sortReviews,
} from '@/lib/domain/reviews'

/**
 * Server reads of Reviews (Wave 5, docs/WAVE5_MAP.md §2.4, §5.7, §7.6; contracts in docs/WAVE5_PLUMBING.md §3).
 * requireReviewsTab(s, tab): module hidden / no reply-review flow → Dashboard; Reported refused (doctor) → /reviews.
 * Doctor (reply-review 'own'): only their own reviews (doctorId = user, or the practitioner row whose userId = user),
 * never hidden ones; Reply only. Admin: everything in branch scope (scopeIds), Report / Withdraw.
 * Reviewer: «سلمى ش.» + initials only (D21); no patient id, file no or contact leaves the server.
 * reviewSummary(s) (Dashboard, Wave 7) never redirects.
 */
export const REVIEW_TABS_HREF = { all: '/reviews', awaiting: '/reviews?tab=awaiting', reported: '/reviews?tab=reported' }

export const canReadReviews = (s) => Boolean(s && s.role && !(s.hiddenModules ?? []).includes('reviews') && access(s.role, 'reply-review') !== 'none')
export function reviewTabsFor(s) {
  if (!canReadReviews(s)) return []
  return access(s.role, 'report-review') === 'full' ? ['all', 'awaiting', 'reported'] : ['all', 'awaiting']
}
export async function requireReviewsTab(s, tab = 'all') {
  if (!canReadReviews(s)) await refuseToDashboard()
  const tabs = reviewTabsFor(s)
  if (!tabs.includes(tab)) await refuseTo(REVIEW_TABS_HREF[tabs[0]])
}

async function readReviews() {
  const [reviews, reviewStats, patients, users, practitioners, services] = await Promise.all(
    ['reviews', 'reviewStats', 'patients', 'users', 'practitioners', 'services'].map((c) => readCollection(c)),
  )
  return { reviews, reviewStats, patients, users, practitioners, services }
}
/** Rows the session may see (branch scope + doctor own + no hidden for own). */
function visibleRows(s, d) {
  const scope = scopeIds(s)
  const a = access(s.role, 'reply-review')
  return d.reviews.filter((r) => scope.includes(r.branchId) && (a === 'full' || (a === 'own' && !r.hidden && isOwnReview(r, s.user, d.practitioners))))
}
const nameOf = (p, loc) => reviewerName(p?.name?.[loc])
/** A review for the browser. */
function clientReview(r, d, s, now) {
  const p = r.patientId ? d.patients.find((x) => x.id === r.patientId) : null
  const doc = r.doctorId ? d.users.find((u) => u.id === r.doctorId) : null
  const prac = r.practitionerId ? d.practitioners.find((x) => x.id === r.practitionerId) : null
  const svc = r.serviceId ? d.services.find((x) => x.id === r.serviceId) : null
  const a = access(s.role, 'reply-review')
  const replier = r.reply?.by ? d.users.find((u) => u.id === r.reply.by) : null
  return {
    id: r.id, branchId: r.branchId, verified: Boolean(r.verified), source: r.source ? { kind: r.source.kind } : null,
    reviewer: p ? { name: { ar: nameOf(p, 'ar'), en: nameOf(p, 'en') }, initials: { ar: reviewerInitials(p.name?.ar), en: reviewerInitials(p.name?.en) }, anonymous: false } : { name: null, initials: null, anonymous: true },
    worker: doc ? { kind: 'doctor', id: doc.id, name: doc.name, initials: doc.initials ?? null } : prac ? { kind: 'practitioner', id: prac.id, name: prac.name, initials: prac.initials ?? null } : null,
    service: r.serviceLabel ?? svc?.name ?? null, unit: r.unitLabel ?? null,
    rating: r.rating, aspects: r.aspects ?? null, text: r.text, createdAt: r.createdAt, replyDueAt: r.replyDueAt,
    status: r.status, hidden: Boolean(r.hidden), partialMask: Boolean(r.partialMask), linkedRefundId: r.linkedRefundId ?? null,
    reply: r.reply ? { text: r.reply.text, at: r.reply.at, editedAt: r.reply.editedAt ?? null, notify: r.reply.notify !== false, late: r.reply.late ?? replyIsLate(r, r.reply.at), by: replier ? { id: replier.id, name: replier.name } : null } : null,
    report: r.report ? { reason: r.report.reason, details: r.report.details ?? null, at: r.report.at, dueAt: r.report.dueAt ?? null, status: r.report.status, decidedAt: r.report.decidedAt ?? null, note: r.report.note ?? null } : null,
    awaiting: awaitingReply(r), hoursLeft: replyHoursLeft(r, now), overdue: replyOverdue(r, now), windowTone: replyWindowTone(r, now),
    can: {
      reply: canReply(a, s.user, r, d.practitioners) && !r.reply,
      editReply: canReply(a, s.user, r, d.practitioners) && Boolean(r.reply),
      report: access(s.role, 'report-review') === 'full' && !hasReport(r) && !r.hidden,
      withdraw: access(s.role, 'report-review') === 'full' && openReport(r),
    },
    link: reviewLink(r.id),
  }
}

/**
 * reviewsPage(s, { tab = 'all', q = '', rating = 'all', practitioner = 'all', sort = 'newest', limit = 10 }) → {
 *   tab, tabs, rows: [clientReview], total, limit, hasMore,
 *   counts: { total, awaiting, underReview, reported } (live, scoped),
 *   summary: { avg, count, shares: [{ stars, count, pct }], aspects, replyRatePct, avgReplyHours, asOf } (reviewStats, D11; avg computed),
 *   byPractitioner: [{ kind, id, name, initials, specialty, avg, count }] (own only for a doctor),
 *   practitioners: filter options [{ id, name }], filters: { ratings, sorts }
 * }
 * «اعرض المزيد» = limit + 10 (the URL keeps ?limit).
 */
export async function reviewsPage(s, { tab = 'all', q = '', rating = 'all', practitioner = 'all', sort = 'newest', limit = REVIEWS_PAGE_SIZE } = {}) {
  await requireReviewsTab(s, tab)
  const now = nowFor(s.settings)
  const d = await readReviews()
  const mine = visibleRows(s, d)
  let rows = mine.filter((r) => inTab(r, tab))
  if (RATING_FILTERS.includes(String(rating)) && rating !== 'all') rows = rows.filter((r) => r.rating === Number(rating))
  if (practitioner !== 'all') rows = rows.filter((r) => r.doctorId === practitioner || r.practitionerId === practitioner)
  if (q) rows = rows.filter((r) => matchesQuery(r, q))
  rows = sortReviews(rows, SORTS.includes(sort) ? sort : 'newest')
  const n = Math.min(Math.max(REVIEWS_PAGE_SIZE, Number(limit) || REVIEWS_PAGE_SIZE), 200)
  const own = access(s.role, 'reply-review') === 'own'
  const byPractitioner = (d.reviewStats.byPractitioner ?? [])
    .filter((x) => !own || x.id === s.user?.id || d.practitioners.some((p) => p.id === x.id && p.userId === s.user?.id))
    .map((x) => {
      const u = x.kind === 'user' ? d.users.find((y) => y.id === x.id) : d.practitioners.find((y) => y.id === x.id)
      return { kind: x.kind, id: x.id, name: u?.name ?? null, initials: u?.initials ?? null, specialty: x.specialty, avg: x.avg, count: x.count }
    })
  const workers = new Map()
  for (const r of mine) {
    if (r.doctorId) { const u = d.users.find((y) => y.id === r.doctorId); if (u) workers.set(u.id, { id: u.id, name: u.name }) }
    if (r.practitionerId) { const p = d.practitioners.find((y) => y.id === r.practitionerId); if (p) workers.set(p.id, { id: p.id, name: p.name }) }
  }
  const st = d.reviewStats
  const avg = ratingAverage(st.dist)
  return {
    tab, tabs: reviewTabsFor(s), rows: rows.slice(0, n).map((r) => clientReview(r, d, s, now)), total: rows.length, limit: n, hasMore: rows.length > n,
    counts: reviewCounts(mine),
    summary: { avg: avg.avg, count: avg.count, shares: ratingShares(st.dist), aspects: st.aspects, replyRatePct: st.replyRatePct, avgReplyHours: st.avgReplyHours, asOf: st.asOf },
    byPractitioner, practitioners: [...workers.values()], filters: { ratings: RATING_FILTERS, sorts: SORTS },
  }
}

/** One review for a dialog (reply / report / edit), scoped; null when not visible. */
export async function reviewById(s, id) {
  if (!canReadReviews(s)) return null
  const d = await readReviews()
  const r = visibleRows(s, d).find((x) => x.id === id)
  return r ? clientReview(r, d, s, nowFor(s.settings)) : null
}

/**
 * Dashboard (Wave 7): { avg, count, awaiting, underReview, replyRatePct, avgReplyHours (reviewStats: the whole history,
 * as drawn 92 %), live: { replied, awaiting, late, replyRatePct, avgReplyHours } (the visible reviews; late replies count
 * as replied, Q3), newest: clientReview|null, nearestReplyHours (Wave 7) } or null. Never redirects. (Review S9.)
 */
export async function reviewSummary(s) {
  if (!canReadReviews(s)) return null
  const now = nowFor(s.settings)
  const d = await readReviews()
  const mine = visibleRows(s, d)
  const avg = ratingAverage(d.reviewStats.dist)
  const c = reviewCounts(mine)
  const newest = sortReviews(mine.filter((r) => !r.hidden), 'newest')[0] ?? null
  const st = d.reviewStats
  return {
    avg: avg.avg, count: avg.count, awaiting: c.awaiting, underReview: c.underReview,
    replyRatePct: st.replyRatePct ?? null, avgReplyHours: st.avgReplyHours ?? null, live: replyStats(mine),
    newest: newest ? clientReview(newest, d, s, now) : null,
    // Wave 7 Dashboard alert «أقربها باقي له {n} ساعة»: hours left on the nearest reply deadline (awaiting, in time).
    nearestReplyHours: mine.map((r) => replyHoursLeft(r, now)).filter((h) => h != null && h > 0).sort((a, b) => a - b)[0] ?? null,
  }
}
