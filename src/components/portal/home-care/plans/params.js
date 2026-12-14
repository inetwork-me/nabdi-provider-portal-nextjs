// URL state of the Care plans tab (server- and client-safe): ?q=&status=. Defaults (D11 status 'all') stay out of the URL.
import { PLAN_FILTERS } from '@/lib/domain/homecare'

const one = (v) => (Array.isArray(v) ? v[0] : v) ?? ''

export function parsePlanParams(sp = {}) {
  const status = one(sp.status)
  return { q: one(sp.q).slice(0, 80), status: PLAN_FILTERS.includes(status) ? status : 'all' }
}

export function planQuery({ q, status }) {
  const p = new URLSearchParams()
  if (q) p.set('q', q)
  if (status && status !== 'all') p.set('status', status)
  return p.toString()
}
