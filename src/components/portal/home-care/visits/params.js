// URL state of the Visits tab (server- and client-safe): ?q=&range=&status=&practitioner=&page=. Defaults stay out of
// the URL (range today-yesterday D16, status all, practitioner all, page 1). Same names as the CSV export query.
import { VISIT_FILTER_STATUSES, VISIT_RANGES } from '@/lib/domain/homecare'

const one = (v) => (Array.isArray(v) ? v[0] : v) ?? ''

export function parseVisitsParams(sp = {}) {
  const range = one(sp.range)
  const status = one(sp.status)
  const practitioner = one(sp.practitioner)
  const page = Number(one(sp.page)) || 1
  return {
    q: one(sp.q).slice(0, 80),
    range: VISIT_RANGES.includes(range) ? range : 'today-yesterday',
    status: VISIT_FILTER_STATUSES.includes(status) ? status : 'all',
    practitioner: /^[\w-]{1,60}$/.test(practitioner) ? practitioner : 'all',
    page: page > 0 ? Math.floor(page) : 1,
  }
}

export function visitsQuery({ q, range, status, practitioner, page }) {
  const p = new URLSearchParams()
  if (q) p.set('q', q)
  if (range && range !== 'today-yesterday') p.set('range', range)
  if (status && status !== 'all') p.set('status', status)
  if (practitioner && practitioner !== 'all') p.set('practitioner', practitioner)
  if (page && page > 1) p.set('page', String(page))
  return p.toString()
}

/** The CSV export URL for the current filters (all pages). */
export function exportHref(filters, locale) {
  const p = new URLSearchParams({ locale, range: filters.range, status: filters.status, practitioner: filters.practitioner })
  if (filters.q) p.set('q', filters.q)
  return `/api/actions/home-care/export?${p}`
}
