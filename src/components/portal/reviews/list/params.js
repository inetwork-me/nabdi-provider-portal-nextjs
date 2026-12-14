// URL state of /reviews (server- and client-safe): ?tab=&q=&rating=&practitioner=&sort=&limit=. Defaults stay out of
// the URL (tab all, rating all, practitioner all, sort newest, limit 10). «اعرض المزيد» = limit + 10 (reviewsPage).
import { RATING_FILTERS, REVIEWS_PAGE_SIZE, REVIEW_TABS, SORTS } from '@/lib/domain/reviews'

const one = (v) => (Array.isArray(v) ? v[0] : v) ?? ''

export function parseReviewParams(sp = {}) {
  const tab = one(sp.tab)
  const rating = one(sp.rating)
  const practitioner = one(sp.practitioner)
  const sort = one(sp.sort)
  const limit = Number(one(sp.limit)) || REVIEWS_PAGE_SIZE
  return {
    tab: REVIEW_TABS.includes(tab) ? tab : 'all',
    q: one(sp.q).slice(0, 80),
    rating: RATING_FILTERS.includes(rating) ? rating : 'all',
    practitioner: /^[\w-]{1,60}$/.test(practitioner) ? practitioner : 'all',
    sort: SORTS.includes(sort) ? sort : 'newest',
    limit: Math.min(200, Math.max(REVIEWS_PAGE_SIZE, Math.floor(limit))),
  }
}

export function reviewsQuery({ tab, q, rating, practitioner, sort, limit }) {
  const p = new URLSearchParams()
  if (tab && tab !== 'all') p.set('tab', tab)
  if (q) p.set('q', q)
  if (rating && rating !== 'all') p.set('rating', rating)
  if (practitioner && practitioner !== 'all') p.set('practitioner', practitioner)
  if (sort && sort !== 'newest') p.set('sort', sort)
  if (limit && limit > REVIEWS_PAGE_SIZE) p.set('limit', String(limit))
  return p.toString()
}

export const isFiltered = (f) => Boolean(f.q) || f.rating !== 'all' || f.practitioner !== 'all'
