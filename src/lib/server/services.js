import 'server-only'
import { readCollection } from './store'
import { contractRates } from './contract'
import { nowFor } from './clock'
import { refuseToDashboard } from './bookings'
import { readScheduleSets, readPeople, person, inBranch } from './schedule'
import { access } from '@/lib/domain/roles'
import { ACTIVE_STATUSES, dayOf } from '@/lib/domain/bookings'
import { breakdown } from '@/lib/domain/commission'
import { allowedRange } from '@/lib/domain/pricing'
import { CATEGORIES, canToggleVisible, logNewestFirst, priceBaseline, serviceBranchIds } from '@/lib/domain/services'
import { leaveOn, shiftTone, weekdayOf } from '@/lib/domain/availability'
import { addDays } from '@/lib/dates'
import { fromMin, toMin } from '@/lib/domain/homecare'

/**
 * Server reads of Services & prices (Wave 3, docs/WAVE3_MAP.md §5.6, §9.3; contracts in docs/WAVE3_PLUMBING.md).
 * Every exported read takes the getSession() result and calls requireServices(s) first (redirect to the Dashboard when
 * the module is hidden for the role / branch). Rows are the services of the session's branches (branchIds ∩ scope),
 * soft-deleted rows left out. Counts are computed (32 · 6 · 27 · 5 · 2 · 1 for the seed).
 *
 * Rights per row (`rights`): edit (admin; coordinator only for visitType 'home' — partial 'home-services'),
 * toggle (hide-service flow + live / price-review). Doctor and accountant read only ('read' partial).
 */
export const SERVICES_PER_PAGE = 9

export const canReadServices = (s) => Boolean(s && s.role && !(s.hiddenModules ?? []).includes('services'))
export async function requireServices(s) {
  if (!canReadServices(s)) await refuseToDashboard()
}
const scopeIds = (s) => (s.allBranches ? s.branches.map((b) => b.id) : [s.branch?.id].filter(Boolean))
const nowOf = (s) => nowFor(s.settings)

/** May the role edit this service (edit-service flow; coordinator 'home-services' → home rows only)? */
export function canEditService(role, svc) {
  const a = access(role, 'edit-service')
  return a === 'full' || (a === 'home-services' && (svc?.visitType ?? 'clinic') === 'home')
}
/**
 * May the role hide / show services (hide-service flow)? With `svc`: that row (review S12, lead decision: the
 * coordinator hides / shows home services only — the same scope as their edit right).
 */
export function canHideService(role, svc) {
  if (access(role, 'hide-service') !== 'full') return false
  if (svc === undefined) return true
  return access(role, 'edit-service') !== 'home-services' || (svc?.visitType ?? 'clinic') === 'home'
}

async function scopedServices(s) {
  const rows = await readCollection('services')
  const ids = new Set(scopeIds(s))
  return rows.filter((x) => !x.deletedAt && serviceBranchIds(x).some((b) => ids.has(b)))
}
const sortServices = (a, b) => (a.order ?? 999) - (b.order ?? 999) || (a.createdAt ?? '').localeCompare(b.createdAt ?? '') || a.id.localeCompare(b.id)
const withRights = (s, svc) => ({
  ...svc,
  // baseline = the last Nabdi-approved price the 15% rule measures from (S5); the Edit price dialog reads it.
  baselineHalalas: priceBaseline(svc),
  rights: { edit: canEditService(s.role, svc), toggle: canHideService(s.role, svc) && canToggleVisible(svc) },
})

/**
 * serviceStats(s) → { total, categories (distinct categories in use), visible, hidden, waiting (pending + price-review),
 *   declined, pending, priceReview }
 */
export async function serviceStats(s) {
  await requireServices(s)
  return statsOf(await scopedServices(s))
}
function statsOf(rows) {
  return {
    total: rows.length,
    categories: new Set(rows.map((x) => x.category).filter(Boolean)).size,
    visible: rows.filter((x) => x.visible !== false).length,
    hidden: rows.filter((x) => x.visible === false).length,
    waiting: rows.filter((x) => x.status === 'pending' || x.status === 'price-review').length,
    pending: rows.filter((x) => x.status === 'pending').length,
    priceReview: rows.filter((x) => x.status === 'price-review').length,
    declined: rows.filter((x) => x.status === 'declined').length,
  }
}

/**
 * catalogPage(s, { q, category, visitType, status, clinicId, page, perPage = 9 }) → { rows: [service + rights + request
 *   (the pending / declined request row or null)], total (after filters), page, pages, perPage, clinic ({ id, name }
 *   when ?clinic= names a clinic in scope, else null), stats, categories
 *   (CATEGORIES with a count each), canAdd }
 * q matches the name (AR / EN). category ∈ CATEGORIES | 'all'; visitType 'clinic'|'home'|'all'; status ∈ SERVICE_STATUSES | 'all'.
 */
export async function catalogPage(s, { q = '', category = 'all', visitType = 'all', status = 'all', clinicId = '', page = 1, perPage = SERVICES_PER_PAGE } = {}) {
  await requireServices(s)
  const [all, requests, clinics] = await Promise.all([scopedServices(s), readCollection('serviceRequests'), clinicId ? readCollection('clinics') : []])
  // Wave 6 Q11: ?clinic= (Settings › Clinics «خدمات العيادة»). Only a clinic of the session's branches filters; any
  // other id is ignored (the whole list shows).
  const scope = new Set(scopeIds(s))
  const clinicRow = clinicId ? clinics.find((c) => c.id === clinicId && scope.has(c.branchId)) : null
  const clinic = clinicRow ? { id: clinicRow.id, name: clinicRow.name } : null
  const needle = q?.trim().toLowerCase()
  const filtered = all
    .filter((x) => !clinic || x.clinicId === clinic.id)
    .filter((x) => category === 'all' || x.category === category)
    .filter((x) => visitType === 'all' || (x.visitType ?? 'clinic') === visitType)
    .filter((x) => status === 'all' || x.status === status)
    .filter((x) => !needle || (x.name.ar.includes(q.trim()) || x.name.en.toLowerCase().includes(needle)))
    .sort(sortServices)
  const pages = Math.max(1, Math.ceil(filtered.length / perPage))
  const p = Math.min(Math.max(1, Number(page) || 1), pages)
  const reqById = new Map(requests.map((r) => [r.id, r]))
  const lastReq = (svc) => (svc.pendingRequestId ? reqById.get(svc.pendingRequestId) : requests.filter((r) => r.serviceId === svc.id).sort((a, b) => b.sentAt.localeCompare(a.sentAt))[0]) ?? null
  return {
    rows: filtered.slice((p - 1) * perPage, p * perPage).map((x) => ({ ...withRights(s, x), request: lastReq(x) })),
    total: filtered.length,
    page: p,
    pages,
    perPage,
    clinic,
    stats: statsOf(all),
    categories: CATEGORIES.map((c) => ({ id: c, count: all.filter((x) => x.category === c).length })),
    canAdd: access(s.role, 'edit-service') === 'full' || access(s.role, 'edit-service') === 'home-services',
  }
}

/** Future active bookings of a service still at `priceHalalas` («14 موعد تبقى بـ 350»). */
async function keptBookings(serviceId, priceHalalas, now) {
  const rows = await readCollection('bookings')
  return rows.filter((b) => b.serviceId === serviceId && ['confirmed', 'rescheduled'].includes(b.status) && b.startsAt >= now && b.priceHalalas === priceHalalas).length
}

/**
 * pendingFor(s) → { cards: [{ request, service (+ rights), type: 'new'|'price'|'declined', sentBy (person),
 *   keptBookings (price: future active bookings kept at the current price), changePct, timeline: [{ step: 'sent', at },
 *   { step: 'review', until: replyBy }, { step: 'decision', at|null }] }], counts: { new, price, declined } }
 * Cards = requests 'pending' + 'declined' (service not deleted), newest first.
 */
export async function pendingFor(s) {
  await requireServices(s)
  const now = nowOf(s)
  const [services, requests, P] = await Promise.all([scopedServices(s), readCollection('serviceRequests'), readPeople()])
  const byId = new Map(services.map((x) => [x.id, x]))
  // A declined request that was resent (or whose service was deleted) is retired (`closedAt`) and leaves the tab.
  const open = requests.filter((r) => ['pending', 'declined'].includes(r.status) && !r.closedAt && byId.has(r.serviceId)).sort((a, b) => b.sentAt.localeCompare(a.sentAt))
  const cards = []
  for (const r of open) {
    const svc = byId.get(r.serviceId)
    const type = r.status === 'declined' ? 'declined' : r.type
    cards.push({
      request: r,
      service: withRights(s, svc),
      type,
      sentBy: person(P.byId.get(r.sentBy), P.clinics),
      changePct: r.changePct,
      keptBookings: r.type === 'price' && r.status === 'pending' ? await keptBookings(svc.id, svc.priceHalalas, now) : 0,
      timeline: [
        { step: 'sent', at: r.sentAt },
        { step: 'review', until: r.replyBy },
        { step: 'decision', at: r.decidedAt ?? null, status: r.status },
      ],
    })
  }
  return { cards, counts: { new: cards.filter((c) => c.type === 'new').length, price: cards.filter((c) => c.type === 'price').length, declined: cards.filter((c) => c.type === 'declined').length } }
}

/**
 * logFor(s, { days = 30 | 'all', serviceId, result }) → { rows: [log row + by (person)], services: [{ id, name }]
 *   (filter options: services with log rows), total }. Newest first. Rows of deleted services stay (name snapshot).
 */
export async function logFor(s, { days = 30, serviceId = null, result = 'all' } = {}) {
  await requireServices(s)
  const now = nowOf(s)
  const [log, all, P, kits] = await Promise.all([readCollection('serviceLog'), readCollection('services'), readPeople(), readKits()])
  const kitById = new Map(kits.map((k) => [k.id, k]))
  const ids = new Set(scopeIds(s))
  const inScope = new Set(all.filter((x) => serviceBranchIds(x).some((b) => ids.has(b))).map((x) => x.id))
  const since = days === 'all' ? null : addDays(dayOf(now), -Number(days || 30))
  const mine = log.filter((r) => inScope.has(r.serviceId))
  const rows = mine
    .filter((r) => !since || dayOf(r.at) >= since)
    .filter((r) => !serviceId || r.serviceId === serviceId)
    .filter((r) => result === 'all' || r.result === result)
    .sort(logNewestFirst)
    .map((r) => withKitNames({ ...r, byPerson: person(P.byId.get(r.by), P.clinics) }, kitById))
  const names = new Map()
  mine.forEach((r) => names.set(r.serviceId, r.serviceName))
  return { rows, total: rows.length, services: [...names].map(([id, name]) => ({ id, name })) }
}

/** v1.2 kit catalogue rows (data/seed kits.json) by id; the display-only pair row (`pair`) is left out. */
async function readKits() {
  return (await readCollection('kits')).filter((k) => !k.pair)
}
const kitName = (k) => ({ id: k.id, name: k.name, short: k.short ?? k.name })
/** Log rows of kind 'kits' (`to` = kit ids) get `kitNames` [{ ar, en }] for «أضفنا العدة المطلوبة: {kits}». */
const withKitNames = (r, kitById) => (r.kind === 'kits' ? { ...r, kitNames: (Array.isArray(r.to) ? r.to : []).map((id) => kitById.get(id)?.name).filter(Boolean) } : r)

/** Home care working week (Sun–Thu) and shift length behind «مين يزور ومتى» (Figma 2079:27502: «الأحد إلى الخميس · 7:00 ص إلى 3:00 م»). */
const HOME_WEEK = [0, 1, 2, 3, 4]
const HOME_SHIFT_MIN = 8 * 60

const WEEK = [0, 1, 2, 3, 4, 5, 6]
/**
 * serviceDetail(s, id) → null | { service (+ rights), request (pending|null), stats: { bookingsMonth, bookingsDelta,
 *   revenueMonthHalalas, rating, ratingCount, channels, demo }, breakdown: commission.breakdown(price, nabdi online)
 *   (earn = «يوصلك من كل حجز»), range: allowedRange(baseline) (±15% of the last Nabdi-approved price, S5), doctors: [person + { branchId, days: [weekday],
 *   from, to, tone }] (the clinic's doctors and this week's shifts, «متى تنحجز»), channels: { nabdi, online, walkin }
 *   (on for at least one branch of the service), recent: last 3 log rows, branches: [{ id, name }],
 *   v1.2 (brief §7.9): kits [{ id, name, short }] (the service's «العدة المطلوبة»), practitioners [{ id, name, initials,
 *   days, from, to }] for a home service («مين يزور ومتى»: practitioners who do the service in its branches, drivers and
 *   those on leave today left out; hours = their shift start + 8 h, Sun–Thu) }
 * stats: the seed demo block when present (Dermatology, map §6.2), else computed from active bookings this
 * Gregorian month of today (bookings + Σ stored prices); rating null until Reviews (Wave 6).
 */
export async function serviceDetail(s, id) {
  await requireServices(s)
  const all = await scopedServices(s)
  const svc = all.find((x) => x.id === id)
  if (!svc) return null
  const now = nowOf(s)
  const today = dayOf(now)
  const home = (svc.visitType ?? 'clinic') === 'home'
  const [requests, log, bookings, branches, sets, P, rates, kits, pracs] = await Promise.all([
    readCollection('serviceRequests'), readCollection('serviceLog'), readCollection('bookings'), readCollection('branches'), readScheduleSets(), readPeople(), contractRates(),
    readKits(), home ? readCollection('practitioners') : [],
  ])
  const kitById = new Map(kits.map((k) => [k.id, k]))
  const svcBranches = serviceBranchIds(svc).filter((b) => scopeIds(s).includes(b) || s.branches.some((x) => x.id === b))
  const offOn = (k) => svcBranches.some((b) => !(branches.find((x) => x.id === b)?.channelsOff ?? []).includes(k))
  const channels = { nabdi: offOn('nabdi'), online: offOn('online'), walkin: offOn('walkin') }
  const month = today.slice(0, 7)
  const prev = addDays(`${month}-01`, -1).slice(0, 7)
  const mine = bookings.filter((b) => b.serviceId === svc.id && ACTIVE_STATUSES.includes(b.status))
  const inMonth = (m) => mine.filter((b) => b.startsAt.slice(0, 7) === m)
  const computed = {
    bookingsMonth: inMonth(month).length,
    bookingsDelta: inMonth(month).length - inMonth(prev).length,
    revenueMonthHalalas: inMonth(month).reduce((n, b) => n + (b.priceHalalas ?? 0), 0),
    rating: null,
    ratingCount: 0,
  }
  const stats = { ...(svc.stats ? { ...computed, ...svc.stats } : { ...computed, demo: false }), channels: Object.values(channels).filter(Boolean).length }
  // «متى تنحجز»: doctors of the service's clinic, with this week's shifts (weekdays + the first shift's hours).
  const start = addDays(today, -weekdayOf(today))
  const dates = WEEK.map((i) => addDays(start, i))
  const doctors = svc.clinicId
    ? P.users
        .filter((u) => u.role === 'doctor' && u.status === 'active' && u.clinicId === svc.clinicId && svcBranches.some((b) => inBranch(u, b)))
        .map((u) => {
          const shifts = sets.shifts.filter((x) => x.staffId === u.id && dates.includes(x.date) && svcBranches.includes(x.branchId) && !leaveOn(sets.leaves, u.id, x.date))
          const first = shifts[0] ?? null
          return { ...person(u, P.clinics), branchId: first?.branchId ?? null, days: [...new Set(shifts.map((x) => weekdayOf(x.date)))].sort(), from: first?.from ?? null, to: first?.to ?? null, tone: first ? shiftTone(first) : null }
        })
    : []
  return {
    service: withRights(s, svc),
    request: svc.pendingRequestId ? requests.find((r) => r.id === svc.pendingRequestId) ?? null : null,
    stats,
    breakdown: breakdown(svc.priceHalalas, { channel: 'nabdi', payment: 'online', rates }),
    rates,
    // S5: the no-review range is measured from the last Nabdi-approved price.
    range: allowedRange(priceBaseline(svc)),
    doctors,
    channels,
    recent: log.filter((r) => r.serviceId === svc.id).sort(logNewestFirst).slice(0, 3).map((r) => withKitNames({ ...r, byPerson: person(P.byId.get(r.by), P.clinics) }, kitById)),
    branches: svcBranches.map((b) => ({ id: b, name: branches.find((x) => x.id === b)?.name ?? null })),
    kits: (svc.kitIds ?? []).map((id) => kitById.get(id)).filter(Boolean).map(kitName),
    practitioners: home
      ? pracs
          .filter((p) => p.type !== 'driver' && (p.serviceIds ?? []).includes(svc.id) && svcBranches.includes(p.branchId) && !(p.leave && p.leave.from <= today && today <= p.leave.to))
          .sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.id.localeCompare(b.id))
          .map((p) => {
            const from = p.shiftStart ?? '07:00'
            return { id: p.id, name: p.name, initials: p.initials ?? null, days: HOME_WEEK, from, to: fromMin(toMin(from) + HOME_SHIFT_MIN) }
          })
      : [],
  }
}

/**
 * Clinics + Nabdi specialties the Add service sheet offers (session branches). → { clinics: [{ id, name, branchId, specialty }],
 * branches, rates, kits: [{ id, name, short }] (v1.2 «العدة المطلوبة» Multi-select; the pair row left out) }
 */
export async function serviceFormOptions(s) {
  await requireServices(s)
  const [clinics, kits] = await Promise.all([readCollection('clinics'), readKits()])
  const ids = new Set(scopeIds(s))
  // §6.11 (d): the contract rates for the Edit price «يوصلك» preview (one source, never the client default).
  return { clinics: clinics.filter((c) => ids.has(c.branchId)).map((c) => ({ id: c.id, name: c.name, branchId: c.branchId, specialty: c.specialty ?? null })), branches: s.branches.map((b) => ({ id: b.id, name: b.name })), rates: await contractRates(), kits: kits.map(kitName) }
}
