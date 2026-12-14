// URL state of the Invoices tab (server- and client-safe): ?q=&range=&status=&method=&page=. Defaults stay out of the
// URL: range «آخر 7 أيام» (as drawn), status all, method all, page 1.
import { LIST_RANGES } from '@/lib/domain/finance'

export const INVOICE_STATUSES = ['all', 'paid', 'partly-refunded', 'refunded']
export const INVOICE_METHODS = ['all', 'mada', 'card', 'applePay', 'tamara', 'cash']
export const DEFAULT_RANGE = '7d'

const one = (v) => (Array.isArray(v) ? v[0] : v) ?? ''

export function parseInvoicesParams(sp = {}) {
  const range = one(sp.range)
  const status = one(sp.status)
  const method = one(sp.method)
  const page = Number(one(sp.page)) || 1
  return {
    q: one(sp.q).slice(0, 80),
    range: LIST_RANGES.includes(range) ? range : DEFAULT_RANGE,
    status: INVOICE_STATUSES.includes(status) ? status : 'all',
    method: INVOICE_METHODS.includes(method) ? method : 'all',
    page: page > 0 ? Math.floor(page) : 1,
  }
}

export function invoicesQuery({ q, range, status, method, page }) {
  const p = new URLSearchParams()
  if (q) p.set('q', q)
  if (range && range !== DEFAULT_RANGE) p.set('range', range)
  if (status && status !== 'all') p.set('status', status)
  if (method && method !== 'all') p.set('method', method)
  if (page && page > 1) p.set('page', String(page))
  return p.toString()
}
