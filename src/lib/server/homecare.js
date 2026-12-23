import 'server-only'
import { readCollection } from './store'
import { nowFor } from './clock'
import { refuseTo, refuseToDashboard, scopeIds } from './bookings'
import { access, can } from '@/lib/domain/roles'
import { timeOptions } from '@/lib/domain/availability'
import { homeCareClosing, homeCareReadIds, patientChannels } from './homecare-actions'
import {
  ACTIVE_VISIT, DAILY_LIMITS, FREQUENCIES, PLAN_FILTERS, PLAN_STATUSES, PLAN_TYPES, PRAC_SERVICES, PROFESSIONS, SERVICE_KEY,
  SUBSTITUTE_REASONS, VISIT_FILTER_STATUSES, VISIT_RANGES, VISITS_PER_PAGE, autoAssignPlan, candidatesFor, canReceive, isLate,
  lateMinOf, lateNotesFor, newestFirst, nextSession, onLeave, pageOf, planAttendance, planProgress, planTotal, pracLiveStatus,
  pracLoad, rangeDates, suggestFor, timelineSteps, toMin, visitDisplayStatus,
} from '@/lib/domain/homecare'
import { COVERAGE_FILTERS } from '@/lib/domain/coverage'
import { coverageFor, coverageView, kitFor, personSlim, vehicleLookups, vehicleOfPrac, vehicleSlim, whoView } from './vehicle-views'

/**
 * Server reads of Home care (Wave 4, docs/WAVE4_MAP.md; contracts in docs/WAVE4_PLUMBING.md). Server pages pass the
 * getSession() result. Every exported page read calls requireHomeCareTab(s, tab) first: module hidden for the role /
 * branch → Dashboard; tab refused for the role → the first tab the role may open (field → Visits, doctor → Care plans).
 * Data is never read for a refused tab. homeCareToday(s) (Dashboard, Wave 7) never redirects: it returns null instead.
 *
 * Privacy (brief §7.10, map §7.9): patients carry name, initials, sex, age, district and channel AVAILABILITY only —
 * never a phone, address or e-mail; the address and mobile reach the practitioner in the app during the visit only.
 * A visit's confirmation `code` is never returned. A practitioner's raw mobile never leaves the server (S10, lead Q4):
 * reads carry `mobileMasked` / `mobileLast4` only; calls go through the masked bridge.
 * Scope (S5): with «كل الفروع» every read drops branches where Home care is off (hcScope = homeCareBranchIds, the same
 * rule as the actions), Dashboard's homeCareToday too. Wave 6 review M3: a branch switched off that still has open
 * visits / plans stays readable («closing down», hcScope = homeCareReadIds) until they finish; its create controls carry
 * the reason 'closing' (awaiting rows: `closing: true`, informational). v1.1 #10 (lead decision 5, Figma 2046:11104):
 * assigning (auto-assign, «عيّنها», the practitioner sheet) stays ENABLED in a closing branch — open visits still need
 * a practitioner to finish; only creating (new visit / plan / session / practitioner) is refused.
 * Field users see their OWN visits only (practitioners[].userId === user.id); nothing else of the module.
 * Every number is computed from the store (D3).
 */
export const HOME_CARE_TABS = ['dispatch', 'visits', 'plans', 'practitioners', 'vehicles']
export const HOME_CARE_TAB_HREF = { dispatch: '/home-care', visits: '/home-care/visits', plans: '/home-care/plans', practitioners: '/home-care/practitioners', vehicles: '/home-care/vehicles' }
/** v1.2: may the role see vehicles at all (tab, columns, cards)? Field = own vehicle only ('own'). */
export const vehicleAccess = (s) => access(s.role, 'vehicle-kit-check')

export const canReadHomeCare = (s) => Boolean(s && s.role && !(s.hiddenModules ?? []).includes('home-care'))
export async function requireHomeCare(s) {
  if (!canReadHomeCare(s)) await refuseToDashboard()
}
/** Tabs the session may open (routes.js MODULES['home-care'].tabs values). Module hidden → []. */
export function homeCareTabsFor(s) {
  if (!canReadHomeCare(s)) return []
  const tabs = []
  if (can(s.role, 'dispatch')) tabs.push('dispatch')
  if (access(s.role, 'track-visit') !== 'none') tabs.push('visits')
  if (access(s.role, 'care-plans') !== 'none') tabs.push('plans')
  if (can(s.role, 'practitioners')) tabs.push('practitioners')
  // v1.2 D9: the Vehicles tab is for full vehicle access; field users reach their own vehicle from their visit.
  if (vehicleAccess(s) === 'full') tabs.push('vehicles')
  return tabs
}
/** Guard of a tab read: hidden module → Dashboard; refused tab → the first allowed tab (or the Dashboard). */
export async function requireHomeCareTab(s, tab) {
  await requireHomeCare(s)
  const tabs = homeCareTabsFor(s)
  if (!tabs.includes(tab)) await (tabs.length ? refuseTo(HOME_CARE_TAB_HREF[tabs[0]]) : refuseToDashboard())
}

// ── Store + joins ──────────────────────────────────────────────────────────────────────────────────────────────
export async function readHomeCare() {
  const [visits, practitioners, plans, districts, patients, services, users, clinics, vehicles, vehicleDays, kits, kitChecks] = await Promise.all(
    ['visits', 'practitioners', 'carePlans', 'districts', 'patients', 'services', 'users', 'clinics', 'vehicles', 'vehicleDays', 'kits', 'kitChecks'].map((c) => readCollection(c)),
  )
  return { visits, practitioners, plans, districts, patients, services, users, clinics, vehicles, vehicleDays, kits, kitChecks }
}
/** The session's own practitioner row (field users), or null. */
export const ownPractitioner = (s, practitioners) => practitioners.find((p) => p.userId && p.userId === s.user?.id) ?? null
/** Field role (track-visit 'own'): only their own visits. */
export const isOwnScope = (s) => access(s.role, 'track-visit') === 'own'
const today = (s) => nowFor(s.settings).slice(0, 10)

/** Joined lookups for one store read. */
export function lookups(data) {
  const byId = (rows) => new Map(rows.map((r) => [r.id, r]))
  return {
    district: byId(data.districts), patient: byId(data.patients), prac: byId(data.practitioners), service: byId(data.services),
    user: byId(data.users), clinic: byId(data.clinics), plan: byId(data.plans), ...vehicleLookups(data),
  }
}
/**
 * v1.2: lookups + today's coverage (L.C) for the session's Home care branches. visitRow then carries vehicle + coverage
 * for today's visits. Roles without vehicle access get no coverage (L.C null), so nothing vehicle-related is computed.
 */
export function lookupsWithCoverage(s, data, date) {
  const L = lookups(data)
  L.C = vehicleAccess(s) === 'none' ? null : coverageFor(data, { date, now: nowFor(s.settings), branchIds: hcScope(s) })
  // The «HC-01 can cover it» fix line is for people who can change vehicles (not the field role).
  L.withFix = vehicleAccess(s) === 'full'
  return L
}
const districtOf = (L, id) => {
  const d = L.district.get(id)
  return d ? { id: d.id, name: d.name, pin: d.pin } : null
}
/** Channel availability booleans; SMS is always available (S3: every Nabdi patient has a verified mobile). */
const channelFlags = (p) => {
  const ok = new Set(patientChannels(p))
  return { sms: ok.has('sms'), whatsapp: ok.has('whatsapp'), email: ok.has('email'), app: ok.has('app') }
}
/** Patient as the portal may show it: no phone / address / e-mail; `channels` = availability booleans (SMS always). */
export function patientView(p, L) {
  if (!p) return null
  return {
    id: p.id, name: p.name, initials: p.initials, sex: p.sex, age: p.age ?? null, district: districtOf(L, p.districtId),
    channels: channelFlags(p),
  }
}
/** Slim practitioner (cells, selects, toasts). */
export const pracSlim = (p) => (p ? { id: p.id, name: p.name, initials: p.initials, sex: p.sex, profession: p.profession } : null)
/**
 * Practitioner row (Practitioners table, Dispatch «الممارسون اليوم», sheet head). branchId = the work scope (home-care
 * branch); branchLabelId = homeBranchId ?? branchId — the branch the Branch column and the sheet subtitle show (S4, Figma:
 * Turki / Hind → naseem «النسيم»).
 */
export function pracCard(p, data, date) {
  return {
    ...pracSlim(p), userId: p.userId ?? null, branchId: p.branchId, homeBranchId: p.homeBranchId ?? null, branchLabelId: p.homeBranchId ?? p.branchId, rating: p.rating ?? null,
    dailyLimit: p.dailyLimit, shiftStart: p.shiftStart ?? null, areas: p.areas ?? [], serviceIds: p.serviceIds ?? [],
    paused: p.paused ?? null, leave: p.leave ?? null, licence: { status: p.licence?.status ?? 'pending', dueBy: p.licence?.dueBy ?? null },
    live: pracLiveStatus(p, data.visits, date), load: pracLoad(p, data.visits, date), onShift: canReceive(p, date), pin: p.location?.pin ?? null,
    type: p.type ?? 'practitioner', vehicle: data.vehicles ? vehicleOfPrac(p.id, data, date) : null, // v1.2 «مركبة اليوم»
  }
}
/** Visit row of lists and dialogs (no code, no contacts). */
export function visitRow(v, L) {
  const svc = L.service.get(v.serviceId)
  return {
    id: v.id, branchId: v.branchId, date: v.date, time: v.time, durationMin: v.durationMin, status: v.status, display: visitDisplayStatus(v),
    lateMin: lateMinOf(v), etaMin: v.status === 'on-the-way' ? (v.field?.etaMin ?? null) : null,
    serviceId: v.serviceId, serviceKey: SERVICE_KEY[v.serviceId] ?? null, serviceName: svc?.name ?? null,
    priceHalalas: v.priceHalalas, channel: v.channel, payment: v.payment, paid: Boolean(v.paid),
    planId: v.planId ?? null, sessionNo: v.sessionNo ?? null, sessionsTotal: v.planId ? (L.plan.get(v.planId)?.sessions?.filter((x) => x.status !== 'cancelled').length ?? null) : null,
    patient: patientView(L.patient.get(v.patientId), L), district: districtOf(L, v.districtId),
    practitioner: pracSlim(L.prac.get(v.practitionerId)), substitution: v.substitution ? { status: v.substitution.status, to: pracSlim(L.prac.get(v.substitution.to)), requestedAt: v.substitution.requestedAt } : null,
    money: { status: v.money?.status ?? 'held', via: v.money?.via ?? 'settlement', weekStart: v.money?.weekStart ?? null, paymentId: v.money?.paymentId ?? null },
    trackingSentAt: v.trackingSentAt ?? null,
    // v1.2: the vehicle (code + type + plate) and today's coverage (null on other dates / cancelled / not-home / no access).
    vehicleCode: v.vehicleCode ?? null, vehicle: vehicleSlim(L.vehicle?.get(v.vehicleCode)),
    coverage: L.C && v.date === L.C.ctx.date ? coverageView(v, L.C, L, { withFix: L.withFix !== false }) : null,
  }
}
/** Branches of the session scope where Home care is on, or off but still closing down (S5, M3). */
export const hcScope = (s) => homeCareReadIds(s, scopeIds(s))
/** Visits the session can see: branch scope with Home care on (+ own only for field users). */
function scopedVisits(s, data) {
  const ids = new Set(hcScope(s))
  let rows = data.visits.filter((v) => ids.has(v.branchId))
  if (isOwnScope(s)) {
    const me = ownPractitioner(s, data.practitioners)
    rows = me ? rows.filter((v) => v.practitionerId === me.id) : []
  }
  return rows
}
const scopedPracs = (s, data) => {
  const ids = new Set(hcScope(s))
  return data.practitioners.filter((p) => ids.has(p.branchId)).sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.id.localeCompare(b.id))
}
const candidateView = (c, L) => ({ ...c, practitioner: pracSlim(L.prac.get(c.practitionerId)) })

// ── Today (Dispatch + Dashboard) ─────────────────────────────────────────────────────────────────────────────────
/**
 * homeCareToday(s) → today's dispatch numbers and lists, or null when the session can't run dispatch (module hidden,
 * no dispatch flow). Wave 7 Dashboard card reads this too (D3):
 * { date, now,
 *   kpis: { visitsToday, onShift, awaiting, nextAwaitingTime, onTheWay, avgEtaMin, late, lateTop{ visitId, practitioner, lateMin } | null,
 *           done, inSession, assigned },
 *   awaiting[visitRow + suggestion{ practitioner, km, freeFrom, inArea, load } | null + candidates[candidate]],
 *   assigned[visitRow] (today's assigned / on the way / in session / done / not-home, by time),
 *   practitioners[pracCard] (on shift or with a visit today, drawn order),
 *   map{ pins[{ key, kind, x, y, label?, name? }], legend: ['awaiting', 'late', 'practitioner'] },
 *   lateNotes[{ practitionerId, lateMin, visitId }] (D5, for the Auto-assign dialog), canAutoAssign }
 * Counts: visitsToday = today's visits except cancelled; onTheWay excludes late ones (late is its own KPI);
 * avgEtaMin = mean field.etaMin of the on-the-way ones; onShift = verified, not paused, not on leave.
 */
/**
 * The Assign dialog's row for one awaiting visit (Dispatch queue, Visits row menu, visit page): visitRow + closing +
 * suggestion + candidates (each with the practitioner's vehicle on the visit's date) + kit.
 */
function assignRowOf(s, v, { data, L, ctx, date }) {
  const withVehicle = (c) => (c ? { ...c, vehicle: L.C ? vehicleOfPrac(c.practitionerId, data, date) : null } : c)
  const sug = suggestFor(v, ctx)
  const needed = L.service.get(v.serviceId)?.kitIds ?? []
  return {
    ...visitRow(v, L), closing: homeCareClosing(s, v.branchId), suggestion: sug && withVehicle(candidateView(sug, L)),
    candidates: candidatesFor(v, ctx).map((c) => withVehicle(candidateView(c, L))),
    kit: L.C && needed.length ? kitFor(needed[0], needed, L) : null, // «فيها {kitShort}»
  }
}
/** assignRowOf for visit `id` when it is awaiting and the role may dispatch, else null (Visits row menu «وزّعها»). */
export async function assignRowFor(s, id) {
  if (!canReadHomeCare(s) || !can(s.role, 'dispatch')) return null
  const data = await readHomeCare()
  const v = scopedVisits(s, data).find((x) => x.id === id)
  if (!v || v.status !== 'awaiting-assignment') return null
  const L = lookupsWithCoverage(s, data, v.date)
  const ctx = { practitioners: scopedPracs(s, data), visits: data.visits, districts: data.districts, now: nowFor(s.settings) }
  return assignRowOf(s, v, { data, L, ctx, date: v.date })
}

export async function homeCareToday(s) {
  if (!canReadHomeCare(s) || !can(s.role, 'dispatch')) return null
  const data = await readHomeCare()
  const date = today(s)
  const L = lookupsWithCoverage(s, data, date)
  const rows = scopedVisits(s, data).filter((v) => v.date === date)
  const pracs = scopedPracs(s, data)
  const awaitingRaw = rows.filter((v) => v.status === 'awaiting-assignment').sort((a, b) => toMin(a.time) - toMin(b.time))
  const lateRows = rows.filter(isLate).sort((a, b) => lateMinOf(b) - lateMinOf(a))
  const wayRows = rows.filter((v) => v.status === 'on-the-way' && !isLate(v))
  const etas = wayRows.map((v) => v.field?.etaMin).filter((n) => typeof n === 'number')
  const ctx = { practitioners: pracs, visits: data.visits, districts: data.districts, now: nowFor(s.settings) }
  const kpis = {
    visitsToday: rows.filter((v) => v.status !== 'cancelled').length,
    onShift: pracs.filter((p) => canReceive(p, date)).length,
    awaiting: awaitingRaw.length,
    nextAwaitingTime: awaitingRaw[0]?.time ?? null,
    onTheWay: wayRows.length,
    avgEtaMin: etas.length ? Math.round(etas.reduce((a, b) => a + b, 0) / etas.length) : null,
    late: lateRows.length,
    lateTop: lateRows[0] ? { visitId: lateRows[0].id, practitioner: pracSlim(L.prac.get(lateRows[0].practitionerId)), lateMin: lateMinOf(lateRows[0]) } : null,
    done: rows.filter((v) => v.status === 'done').length,
    inSession: rows.filter((v) => v.status === 'in-session').length,
    assigned: rows.filter((v) => v.status === 'assigned').length,
  }
  // v1.2 (§7.4): coverage gaps of today's placed visits (awaiting ones aren't placed yet) + vehicles out.
  const gapRows = rows.filter((v) => v.status !== 'awaiting-assignment').map((v) => L.C?.byVisit.get(v.id)).filter((c) => c && !c.closed && c.state !== 'covered')
  const gapMissing = gapRows.filter((c) => c.state !== 'late').length
  kpis.gaps = { total: gapRows.length, missing: gapMissing, late: gapRows.length - gapMissing }
  const vehicleCards = L.C ? vehicleCardsOf(L, data, date) : []
  kpis.vehiclesOut = vehicleCards.filter((c) => c.status === 'route' || c.status === 'visit').length
  kpis.vehiclesTotal = vehicleCards.length
  const awaiting = awaitingRaw.map((v) => assignRowOf(s, v, { data, L, ctx, date }))
  const assigned = rows.filter((v) => v.status !== 'awaiting-assignment' && v.status !== 'cancelled').sort((a, b) => toMin(a.time) - toMin(b.time) || a.id.localeCompare(b.id)).map((v) => visitRow(v, L))
  const practitioners = pracs.filter((p) => canReceive(p, date) || rows.some((v) => v.practitionerId === p.id)).map((p) => pracCard(p, data, date))
  const branch = data.districts.find((d) => d.id === (s.branch?.districtId ?? s.branch?.id ?? 'aziziyah')) ?? data.districts.find((d) => d.id === 'aziziyah')
  const pins = [{ key: 'branch', kind: 'branch', x: branch?.pin?.x ?? 50, y: branch?.pin?.y ?? 50, label: true }]
  // v1.2: vehicle pins (HC codes) replace the practitioner car pins of practitioners riding a vehicle that's out.
  const onVehicle = new Set()
  for (const c of vehicleCards) {
    if (!(c.status === 'route' || c.status === 'visit') || !c.pin) continue
    c.crew.forEach((p) => onVehicle.add(p.id))
    pins.push({ key: c.code, kind: 'vehicle', x: c.pin.x, y: c.pin.y, label: c.code, late: c.summary.state === 'late' })
  }
  for (const p of practitioners) {
    const live = p.live.key
    if (!p.pin || !['late', 'on-the-way', 'on-visit'].includes(live) || onVehicle.has(p.id)) continue
    pins.push({ key: p.id, kind: live === 'late' ? 'late' : live === 'on-the-way' ? 'practitioner' : 'idle', x: p.pin.x, y: p.pin.y, name: p.name })
  }
  for (const v of awaiting) if (v.district?.pin) pins.push({ key: v.id, kind: 'awaiting', x: v.district.pin.x, y: v.district.pin.y, name: v.patient?.name })
  const plan = autoAssignPlan(awaitingRaw, ctx)
  return {
    date, now: nowFor(s.settings), kpis, awaiting, assigned, practitioners,
    map: { pins, legend: L.C ? ['awaiting', 'late', 'practitioner', 'vehicle'] : ['awaiting', 'late', 'practitioner'] },
    vehicles: vehicleCards,
    lateNotes: lateNotesFor(plan.assigned.map((a) => a.practitionerId), data.visits),
    canAutoAssign: awaitingRaw.length > 0, // v1.1 decision 5: closing branches still assign
  }
}
/**
 * «المركبات اليوم» rows (§7.4): [{ code, type, plate, status, crew[person], load{ count, of }, next{ time, patient } | null,
 *   current{ patient } | null (at a visit), missingKit: kit | null (a stop missing a kit), outOfService{ until } | null,
 *   summary, pin{ x, y } | null }] in code order.
 */
function vehicleCardsOf(L, data, date) {
  const rows = []
  for (const [code, b] of L.C.byVehicle) {
    const open = b.route.filter((v) => !['done', 'cancelled', 'not-home'].includes(v.status))
    const cur = b.route.find((v) => v.status === 'in-session')
    const nxt = open.find((v) => v.status !== 'in-session')
    const miss = b.route.map((v) => L.C.byVisit.get(v.id)).find((c) => c && c.missing === 'kit')
    const needed = miss ? (L.service.get(b.route.find((v) => L.C.byVisit.get(v.id) === miss)?.serviceId)?.kitIds ?? []) : []
    const driver = data.practitioners.find((p) => p.id === b.day?.location?.practitionerId) ?? b.crew[0]
    rows.push({
      ...vehicleSlim(b.vehicle), status: b.status, crew: b.crew.map(personSlim), load: b.load,
      next: nxt ? { time: nxt.time, patient: personSlim(L.patient.get(nxt.patientId)) } : null,
      current: cur ? { patient: personSlim(L.patient.get(cur.patientId)) } : null,
      missingKit: miss ? kitFor(miss.what, needed, L) : null,
      outOfService: b.vehicle.outOfService && b.status === 'maintenance' ? { until: b.vehicle.outOfService.until ?? null, reason: b.vehicle.outOfService.reason ?? null } : null,
      summary: b.summary, pin: driver?.location?.pin ?? null,
    })
  }
  return rows.sort((a, b) => a.code.localeCompare(b.code))
}
/** Daily dispatch tab read (guarded): homeCareToday(s). */
export async function dispatchFor(s) {
  await requireHomeCareTab(s, 'dispatch')
  return homeCareToday(s)
}

// ── Visits tab ───────────────────────────────────────────────────────────────────────────────────────────────
/**
 * visitsPage(s, { q, range = 'today-yesterday', status = 'all', practitionerId = 'all', page = 1, perPage = 10 })
 * → { rows[visitRow], total, page, pages, perPage, from, to, q, range, status, practitionerId,
 *     facets{ ranges, statuses, practitioners[{ id, name }] }, canAutoAssign, canExport, awaitingToday, own }
 * Newest first (D8). q matches the visit id or the patient's name (AR / EN). status = a display key (late counts as
 * its own status; 'upcoming' = assigned). Field users get their own visits (own: true) and no facets of others.
 */
export async function visitsPage(s, { q = '', range = 'today-yesterday', status = 'all', practitionerId = 'all', vehicle = 'all', coverage = 'all', page = 1, perPage = VISITS_PER_PAGE } = {}) {
  await requireHomeCareTab(s, 'visits')
  const data = await readHomeCare()
  const date = today(s)
  const L = lookupsWithCoverage(s, data, date)
  const vAccess = vehicleAccess(s)
  const r = VISIT_RANGES.includes(range) ? range : 'today-yesterday'
  const st = VISIT_FILTER_STATUSES.includes(status) ? status : 'all'
  const window = rangeDates(r, date)
  const base = scopedVisits(s, data)
  const needle = String(q ?? '').trim().toLowerCase()
  let rows = base.filter((v) => !window || (v.date >= window.from && v.date <= window.to))
  if (st !== 'all') rows = rows.filter((v) => visitDisplayStatus(v) === st)
  if (practitionerId && practitionerId !== 'all') rows = rows.filter((v) => v.practitionerId === practitionerId)
  // v1.2 filters (§7.5): vehicle = code | 'none' (no vehicle); coverage = a state | 'gaps' (missing + late + none, open only).
  const veh = vAccess === 'full' && vehicle && vehicle !== 'all' ? String(vehicle) : 'all'
  const cov = vAccess === 'full' && (COVERAGE_FILTERS.includes(coverage) || coverage === 'gaps') ? coverage : 'all'
  if (veh === 'none') rows = rows.filter((v) => !v.vehicleCode && v.status !== 'cancelled')
  else if (veh !== 'all') rows = rows.filter((v) => v.vehicleCode === veh)
  if (cov !== 'all') {
    rows = rows.filter((v) => {
      const c = L.C?.byVisit.get(v.id)
      if (!c) return false
      if (cov === 'gaps') return !c.closed && c.state !== 'covered' && v.status !== 'awaiting-assignment'
      return c.state === cov
    })
  }
  if (needle) {
    rows = rows.filter((v) => {
      const p = L.patient.get(v.patientId)
      return v.id.toLowerCase().includes(needle) || [p?.name?.ar, p?.name?.en].some((n) => n && n.toLowerCase().includes(needle))
    })
  }
  rows.sort(newestFirst)
  const pg = pageOf(rows.length, page, perPage)
  const own = isOwnScope(s)
  return {
    rows: rows.slice(pg.offset, pg.offset + pg.perPage).map((v) => visitRow(v, L)), ...pg,
    q: String(q ?? ''), range: r, status: st, practitionerId: practitionerId || 'all', vehicle: veh, coverage: cov,
    facets: {
      ranges: VISIT_RANGES, statuses: VISIT_FILTER_STATUSES, practitioners: own ? [] : scopedPracs(s, data).map(pracSlim),
      vehicles: vAccess === 'full' ? (L.C?.ctx.vehicles ?? []).map(vehicleSlim) : [], coverage: vAccess === 'full' ? COVERAGE_FILTERS : [],
    },
    rights: { vehicles: vAccess === 'full', changeVehicle: can(s.role, 'vehicle-change') }, // v1.2 column / filters / row menu
    canAutoAssign: can(s.role, 'dispatch') && base.some((v) => v.date === date && v.status === 'awaiting-assignment'),
    canExport: can(s.role, 'track-visit'),
    awaitingToday: base.filter((v) => v.date === date && v.status === 'awaiting-assignment').length,
    own,
  }
}

/** Channels of a patient for the Send-to-patient block (no print): [{ key, available }] in drawn order. */
export const SEND_ORDER = ['sms', 'whatsapp', 'app', 'email']
export const patientChannelRows = (p) => {
  const ok = new Set(patientChannels(p))
  return SEND_ORDER.map((key) => ({ key, available: ok.has(key) }))
}

/**
 * visitDetail(s, id) → null (notFound: other branch, or not the field user's own) or
 * { visit: visitRow + { note, field{ leftAt, etaAt, etaMin, km, lateMin, arrivedAt, checkInBy, at }, confirmedAt, doneAt,
 *            cancelledAt, cancelReason, refund, substitution (full), activity },
 *   patient: patientView, practitioner: pracCard | null, plan: { id, title, sessionNo, total } | null,
 *   timeline: timelineSteps(visit), map: { pins[], eta{ leftAt, km, etaMin, etaAt, lateMin } | null },
 *   sendChannels: [{ key, available }] (sms · whatsapp · app · email; disabled rows read homeCare.channels.missing.<key>),
 *   substituteCandidates: [candidate] (only with the substitute right), substituteReasons,
 *   rights: { cancel, substitute, sendLink, message, call }, reasons: { cancel, substitute, sendLink } (null | 'role' | 'status' | 'pending') }
 */
export async function visitDetail(s, id) {
  await requireHomeCareTab(s, 'visits')
  const data = await readHomeCare()
  const v = scopedVisits(s, data).find((x) => x.id === id)
  if (!v) return null
  const date = today(s)
  const L = lookupsWithCoverage(s, data, date)
  const prac = L.prac.get(v.practitionerId)
  const patient = L.patient.get(v.patientId)
  const plan = v.planId ? L.plan.get(v.planId) : null
  const f = v.field ?? null
  const homePin = L.district.get(v.districtId)?.pin
  const pins = []
  if (f?.pin && ['on-the-way', 'in-session', 'assigned'].includes(v.status)) {
    pins.push({ key: 'practitioner', kind: isLate(v) ? 'late' : v.status === 'in-session' ? 'idle' : 'practitioner', x: f.pin.x, y: f.pin.y, label: prac ? prac.name : true })
  }
  if (homePin) pins.push({ key: 'home', kind: 'home', x: homePin.x, y: homePin.y, label: true })
  const status = v.status
  const roleCancel = can(s.role, 'dispatch')
  const roleSub = can(s.role, 'substitute')
  const roleLink = access(s.role, 'track-visit') !== 'none'
  const pendingSub = v.substitution?.status === 'pending'
  const reasons = {
    cancel: !roleCancel ? 'role' : !['awaiting-assignment', 'assigned', 'on-the-way'].includes(status) ? 'status' : null,
    substitute: !roleSub ? 'role' : !['assigned', 'on-the-way'].includes(status) ? 'status' : pendingSub ? 'pending' : null,
    sendLink: !roleLink ? 'role' : !['assigned', 'awaiting-patient', 'on-the-way'].includes(status) ? 'status' : null,
  }
  const ctx = { practitioners: scopedPracs(s, data), visits: data.visits, districts: data.districts, now: nowFor(s.settings) }
  return {
    visit: {
      ...visitRow(v, L), note: v.note ?? null,
      field: f && { leftAt: f.leftAt ?? null, etaAt: f.etaAt ?? null, etaMin: f.etaMin ?? null, km: f.km ?? null, lateMin: lateMinOf(v), arrivedAt: f.arrivedAt ?? null, checkInBy: f.checkInBy ?? null, at: f.at ?? null, notHomeAt: f.notHomeAt ?? null, timeLoggedMin: f.timeLoggedMin ?? null },
      confirmedAt: v.confirmedAt ?? null, doneAt: v.doneAt ?? null, cancelledAt: v.cancelledAt ?? null, cancelReason: v.cancelReason ?? null,
      refund: v.refund ?? null, substitution: v.substitution ? { ...v.substitution, toPractitioner: pracSlim(L.prac.get(v.substitution.to)) } : null,
      activity: v.activity ?? [], createdAt: v.createdAt, source: v.source ?? 'nabdi',
    },
    patient: patientView(patient, L),
    practitioner: prac ? pracCard(prac, data, date) : null,
    plan: plan ? { id: plan.id, title: plan.title, sessionNo: v.sessionNo, total: planProgress(plan).total } : null,
    timeline: timelineSteps(v),
    map: { pins, eta: f && status === 'on-the-way' ? { leftAt: f.leftAt, km: f.km, etaMin: f.etaMin, etaAt: f.etaAt, lateMin: lateMinOf(v) } : null },
    sendChannels: patientChannelRows(patient),
    substituteCandidates: roleSub && !reasons.substitute ? candidatesFor(v, { ...ctx, excludeId: v.practitionerId }).map((c) => candidateView(c, L)) : [],
    substituteReasons: SUBSTITUTE_REASONS,
    rights: {
      cancel: !reasons.cancel, substitute: !reasons.substitute, sendLink: !reasons.sendLink, message: can(s.role, 'track-visit') && Boolean(prac), call: can(s.role, 'track-visit') && Boolean(prac),
      // Figma 2027:2910 draws «غيّر المركبة» on NB-HV-4821 (on the way): assigned and on-the-way visits can move.
      changeVehicle: can(s.role, 'vehicle-change') && ['assigned', 'on-the-way'].includes(status),
    },
    reasons,
    vehicle: vehicleCardOf(s, v, L, data),
    // Awaiting + dispatch role: the Assign dialog's row («وزّعها» replaces «بدّل الممارس», code-side addition).
    assign: roleCancel && status === 'awaiting-assignment' ? assignRowOf(s, v, { data, L: v.date === date ? L : lookupsWithCoverage(s, data, v.date), ctx, date: v.date }) : null,
  }
}
/**
 * v1.2 visit detail «المركبة» card (§7.6) → null (no vehicle access, or no vehicle and not today) or
 * { ...vehicleSlim | null, driver: person | null, startedAt, coverage (coverageView, with checks), own: boolean (field: their
 *   vehicle → link to it), href: '/home-care/vehicles/<code>' | null }
 */
function vehicleCardOf(s, v, L, data) {
  const a = vehicleAccess(s)
  if (a === 'none') return null
  const veh = v.vehicleCode ? L.vehicle.get(v.vehicleCode) : null
  if (!veh && !(L.C && v.date === L.C.ctx.date)) return null
  const b = veh ? L.C?.byVehicle.get(veh.code) : null
  const driverId = b?.day?.location?.practitionerId ?? b?.crew?.[0]?.id ?? null
  const startedAt = b?.day?.startedAt ?? null
  return {
    ...(vehicleSlim(veh) ?? { code: null }), driver: whoView(driverId, L), startedAt,
    coverage: L.C && v.date === L.C.ctx.date ? coverageView(v, L.C, L, { withFix: L.withFix !== false }) : null,
    own: a === 'own', href: veh && (a === 'full' || a === 'own') ? `/home-care/vehicles/${veh.code}` : null,
  }
}

// ── Care plans ───────────────────────────────────────────────────────────────────────────────────────────────
const STATUS_RANK = { active: 0, paused: 1, done: 2 }
/** Plan card (Care plans tab). */
function planCard(p, L) {
  const next = nextSession(p)
  return {
    id: p.id, status: p.status, type: p.type, title: p.title, frequency: p.frequency, priceHalalas: p.priceHalalas, total: planTotal(p),
    patient: patientView(L.patient.get(p.patientId), L), practitioner: pracSlim(L.prac.get(p.practitionerId)),
    progress: planProgress(p), next: next ? { date: next.date, time: next.time, no: next.no } : null,
    pauseNote: p.pauseNote ?? null, pausedAt: p.pausedAt ?? null, finishedAt: p.finishedAt ?? null,
  }
}
const scopedPlans = (s, data) => {
  const ids = new Set(hcScope(s))
  return data.plans.filter((p) => ids.has(p.branchId))
}
/**
 * plansFor(s, { q, status = 'all' }) → { rows[planCard], total, status, q, counts{ all, active, paused, done }, statuses: PLAN_FILTERS, canCreate }
 * Order: active → paused → done, then newest created first (drawn card order). D11: default «كل الخطط».
 */
export async function plansFor(s, { q = '', status = 'all' } = {}) {
  await requireHomeCareTab(s, 'plans')
  const data = await readHomeCare()
  const L = lookups(data)
  const st = PLAN_FILTERS.includes(status) ? status : 'all'
  const all = scopedPlans(s, data)
  const needle = String(q ?? '').trim().toLowerCase()
  let rows = all.filter((p) => st === 'all' || p.status === st)
  if (needle) {
    rows = rows.filter((p) => {
      const pt = L.patient.get(p.patientId)
      return [pt?.name?.ar, pt?.name?.en, p.id].some((n) => n && n.toLowerCase().includes(needle))
    })
  }
  rows.sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status] || String(b.createdAt).localeCompare(String(a.createdAt)) || b.id.localeCompare(a.id))
  const counts = { all: all.length, ...Object.fromEntries(PLAN_STATUSES.map((k) => [k, all.filter((p) => p.status === k).length])) }
  return { rows: rows.map((p) => planCard(p, L)), total: rows.length, status: st, q: String(q ?? ''), counts, statuses: PLAN_FILTERS, canCreate: can(s.role, 'care-plans') }
}

/**
 * planDetail(s, id) → null or
 * { plan: planCard + { startDate, time, sessionsTotal, goals, surgery, payment, createdAt, updatedAt },
 *   patient: patientView, practitioner: pracSlim,
 *   sessions[{ no, date, time, status, confirmedAt, caption, visitId, priceHalalas, paid?, practitioner: pracSlim, current }],
 *   stats{ progress, next{ date, time, no } | null, attendance{ pct, missed }, total, perSessionHalalas, count },
 *   referrer: { id, name, specialty } | null,
 *   rights{ edit, pause, resume, addSession }, reasons{ edit, pause, resume, addSession } (null | 'role' | 'status' |
 *   'closing' — addSession only: Home care is off for the plan's branch, M3) }
 */
export async function planDetail(s, id) {
  await requireHomeCareTab(s, 'plans')
  const data = await readHomeCare()
  const p = scopedPlans(s, data).find((x) => x.id === id)
  if (!p) return null
  const L = lookups(data)
  const role = can(s.role, 'care-plans')
  const why = (okStatus) => (!role ? 'role' : !okStatus ? 'status' : null)
  const reasons = { edit: why(p.status !== 'done'), pause: why(p.status === 'active'), resume: why(p.status === 'paused'), addSession: why(p.status === 'active') ?? (homeCareClosing(s, p.branchId) ? 'closing' : null) }
  const ref = p.referrer?.doctorId ? L.user.get(p.referrer.doctorId) : null
  const refClinic = ref?.clinicId ? L.clinic.get(ref.clinicId) : null
  return {
    plan: { ...planCard(p, L), startDate: p.startDate, time: p.time, sessionsTotal: p.sessionsTotal, goals: p.goals ?? [], surgery: p.surgery ?? null, payment: p.payment ?? null, createdAt: p.createdAt, updatedAt: p.updatedAt },
    patient: patientView(L.patient.get(p.patientId), L),
    practitioner: pracSlim(L.prac.get(p.practitionerId)),
    sessions: (p.sessions ?? []).map((x) => ({ ...x, practitioner: pracSlim(L.prac.get(x.practitionerId)), current: x.status === 'in-session', vehicleCode: (x.visitId && data.visits.find((vv) => vv.id === x.visitId)?.vehicleCode) || null })),
    stats: { progress: planProgress(p), next: nextSession(p) && { date: nextSession(p).date, time: nextSession(p).time, no: nextSession(p).no }, attendance: planAttendance(p), total: planTotal(p), perSessionHalalas: p.priceHalalas, count: (p.sessions ?? []).filter((x) => x.status !== 'cancelled').length },
    referrer: ref ? { id: ref.id, name: ref.name, specialty: refClinic?.specialty ?? null } : null,
    rights: Object.fromEntries(Object.entries(reasons).map(([k, r]) => [k, !r])),
    reasons,
  }
}

// ── Practitioners ────────────────────────────────────────────────────────────────────────────────────────────
/** practitionersFor(s, { q, profession = 'all' }) → { rows[pracCard], total, q, profession, professions: ['all', …PROFESSIONS], canAdd } */
export async function practitionersFor(s, { q = '', profession = 'all' } = {}) {
  await requireHomeCareTab(s, 'practitioners')
  const data = await readHomeCare()
  const date = today(s)
  const pf = PROFESSIONS.includes(profession) ? profession : 'all'
  const needle = String(q ?? '').trim().toLowerCase()
  let rows = scopedPracs(s, data)
  if (pf !== 'all') rows = rows.filter((p) => p.profession === pf)
  if (needle) rows = rows.filter((p) => [p.name?.ar, p.name?.en].some((n) => n && n.toLowerCase().includes(needle)))
  return { rows: rows.map((p) => pracCard(p, data, date)), total: rows.length, q: String(q ?? ''), profession: pf, professions: ['all', ...PROFESSIONS], canAdd: can(s.role, 'practitioners') }
}

/**
 * practitionerSheet(s, id) → null or
 * { practitioner: pracCard + { scfhs, mobileMasked, mobileLast4, areaNames[{ id, name }], services[{ id, key }] },
 *   todayVisits[visitRow] (by time), form: { name, sex, profession, scfhs, mobileMasked, mobileLast4, branchId, dailyLimit,
 *   areas, serviceIds, licenceLocked } (Edit sheet prefill — NO raw mobile, S10: leave the field blank to keep the number;
 *   edit-practitioner gets `mobile` only when a new one was typed),
 *   rights{ edit, pause, resume, assign, viewSchedule }, scheduleHref: '/schedule/staff/<userId>' | null,
 *   reasons{ viewSchedule: null | 'app-only' | 'role', assign: null | 'unavailable' } (v1.1 decision 5: a closing branch still
 *   assigns) }
 */
const last4 = (p) => String(p.mobile ?? p.mobileMasked ?? '').replace(/\D/g, '').slice(-4) || null
export async function practitionerSheet(s, id) {
  await requireHomeCareTab(s, 'practitioners')
  const data = await readHomeCare()
  const p = scopedPracs(s, data).find((x) => x.id === id)
  if (!p) return null
  const L = lookups(data)
  const date = today(s)
  const card = pracCard(p, data, date)
  const role = can(s.role, 'practitioners')
  const schedReason = !p.userId ? 'app-only' : !can(s.role, 'staff-schedules') ? 'role' : null
  return {
    practitioner: {
      ...card, scfhs: p.scfhs, mobileMasked: p.mobileMasked, mobileLast4: last4(p),
      areaNames: (p.areas ?? []).map((a) => districtOf(L, a)).filter(Boolean),
      services: (p.serviceIds ?? []).map((sid) => ({ id: sid, key: SERVICE_KEY[sid] ?? null })),
    },
    todayVisits: data.visits.filter((v) => v.practitionerId === p.id && v.date === date && v.status !== 'cancelled').sort((a, b) => toMin(a.time) - toMin(b.time)).map((v) => visitRow(v, L)),
    form: role ? { name: p.name, sex: p.sex, profession: p.profession, scfhs: p.scfhs, mobileMasked: p.mobileMasked ?? '', mobileLast4: last4(p), branchId: p.branchId, dailyLimit: p.dailyLimit, areas: p.areas ?? [], serviceIds: p.serviceIds ?? [], licenceLocked: p.licence?.status === 'verified' } : null,
    rights: { edit: role, pause: role && !p.paused, resume: role && Boolean(p.paused), assign: can(s.role, 'dispatch') && canReceive(p, date), viewSchedule: !schedReason },
    scheduleHref: p.userId ? `/schedule/staff/${p.userId}` : null,
    reasons: { viewSchedule: schedReason, assign: !canReceive(p, date) ? 'unavailable' : null },
  }
}

/**
 * formOptions(s) → the Selects of the sheets / dialogs (no redirect; module guard only):
 * { today, practitioners[pracSlim + { serviceIds, branchId, onShift, onLeave }], patients[{ id, name, initials, sex, district }] (home-care patients),
 *   districts[{ id, name }], branches[{ id, name }] (branches in scope with home care on), professions, frequencies,
 *   planTypes[{ id, serviceId, profession }], dailyLimits, services[{ id, key, name, durationMin, priceHalalas }] (PRAC_SERVICES order),
 *   times (30-min Select options 06:00–22:00), substituteReasons }
 */
export async function formOptions(s) {
  await requireHomeCare(s)
  const data = await readHomeCare()
  const L = lookups(data)
  const date = today(s)
  const scope = new Set(hcScope(s))
  return {
    today: date,
    practitioners: scopedPracs(s, data).map((p) => ({ ...pracSlim(p), serviceIds: p.serviceIds ?? [], branchId: p.branchId, onShift: canReceive(p, date), onLeave: onLeave(p, date), licence: p.licence?.status ?? 'pending', paused: Boolean(p.paused) })),
    patients: data.patients.filter((p) => p.homeCare).map((p) => ({ id: p.id, name: p.name, initials: p.initials, sex: p.sex, district: districtOf(L, p.districtId) })),
    districts: data.districts.map((d) => ({ id: d.id, name: d.name })),
    branches: s.branches.filter((b) => scope.has(b.id) && !(b.modulesOff ?? []).includes('home-care')).map((b) => ({ id: b.id, name: b.short ?? b.name })),
    professions: PROFESSIONS, frequencies: FREQUENCIES, planTypes: PLAN_TYPES, dailyLimits: DAILY_LIMITS,
    services: PRAC_SERVICES.map((id) => L.service.get(id)).filter(Boolean).map((x) => ({ id: x.id, key: SERVICE_KEY[x.id], name: x.name, durationMin: x.durationMin, priceHalalas: x.priceHalalas })),
    times: timeOptions({ from: '06:00', to: '22:00', stepMin: 30 }),
    substituteReasons: SUBSTITUTE_REASONS,
    // v1.2 Assign «المركبة» Select: today's vehicles in scope with their working crew (first names in the UI).
    vehicles: vehicleAccess(s) === 'full' ? vehicleOptions(s, data, date) : [],
  }
}
function vehicleOptions(s, data, date) {
  const C = coverageFor(data, { date, now: nowFor(s.settings), branchIds: hcScope(s) })
  return [...C.byVehicle.values()].map((b) => ({ ...vehicleSlim(b.vehicle), status: b.status, crew: b.crew.map(personSlim), serviceIds: b.vehicle.serviceIds ?? [], load: b.load }))
    .sort((a, b) => a.code.localeCompare(b.code))
}

/** Is `v` one of today's open visits (helper for UIs that gate row menus). */
export const isOpenVisit = (v) => ACTIVE_VISIT.includes(v.status) || v.status === 'awaiting-assignment' || v.status === 'awaiting-patient'
