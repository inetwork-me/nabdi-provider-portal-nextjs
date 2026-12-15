// URL state of the Services lists (server- and client-safe). My services: ?q=&category=&visit=&clinic=&page=
// (clinic: Settings › Clinics «خدمات العيادة», Wave 6 Q11).
// Change log: ?q=&result=&days=&service=. Defaults are left out of the URL.
import { CATEGORIES, LOG_RESULTS } from '@/lib/domain/services'

const one = (v) => (Array.isArray(v) ? v[0] : v) ?? ''

export function parseCatalogParams(sp = {}) {
  const category = one(sp.category)
  const visit = one(sp.visit)
  const page = Number(one(sp.page)) || 1
  return {
    q: one(sp.q).slice(0, 80),
    category: CATEGORIES.includes(category) ? category : 'all',
    visit: ['clinic', 'home'].includes(visit) ? visit : 'all',
    clinic: /^[\w-]{1,60}$/.test(one(sp.clinic)) ? one(sp.clinic) : '',
    page: page > 0 ? Math.floor(page) : 1,
  }
}

export function catalogQuery({ q, category, visit, clinic, page }) {
  const p = new URLSearchParams()
  if (q) p.set('q', q)
  if (category && category !== 'all') p.set('category', category)
  if (visit && visit !== 'all') p.set('visit', visit)
  if (clinic) p.set('clinic', clinic)
  if (page && page > 1) p.set('page', String(page))
  return p.toString()
}

export const LOG_PERIODS = ['7', '30', '90', 'all']

export function parseLogParams(sp = {}) {
  const result = one(sp.result)
  const days = one(sp.days)
  return {
    q: one(sp.q).slice(0, 80),
    result: LOG_RESULTS.includes(result) ? result : 'all',
    days: LOG_PERIODS.includes(days) ? days : '30',
    service: /^[\w-]{1,60}$/.test(one(sp.service)) ? one(sp.service) : '',
  }
}

export function logQuery({ q, result, days, service }) {
  const p = new URLSearchParams()
  if (q) p.set('q', q)
  if (result && result !== 'all') p.set('result', result)
  if (days && days !== '30') p.set('days', days)
  if (service) p.set('service', service)
  return p.toString()
}
