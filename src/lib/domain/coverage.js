import { CLOSED_VISIT, etaMinutes, fromMin, hhmmOf, kmBetween, lateMinOf, onLeave, toMin } from './homecare'

/**
 * v1.2 Home care vehicles + visit coverage (CODE_CHAT_PROVIDER_PORTAL_V1_2_VEHICLES.md §5, §6). Pure: the server reads,
 * the actions and the browser build all call these with plain rows.
 *
 * A visit is COVERED when all four checks pass:
 *   1 service  the vehicle's serviceIds include the visit's service
 *   2 kit      every kit the service needs (service.kitIds) is on the vehicle AND today's latest kit check says 'ok'
 *   3 crew     someone in today's crew (drivers never count, nobody on leave) can do the service
 *   4 time     on the vehicle's ordered route the ETA is no later than the visit time
 * Result order: no vehicle (or the vehicle is out of service) → 'none'; a failing service / kit / crew check →
 * 'missing' (+ missing, what); only time fails → 'late' (+ lateMin); else 'covered'. Closed visits get no coverage.
 */

export const VEHICLE_TYPES = ['car', 'equipped', 'ambulance']
export const VEHICLE_STATUSES = ['route', 'visit', 'base', 'off', 'maintenance']
/** Badge (Soft) variant per vehicle status (brief §4). */
export const VEHICLE_STATUS_BADGE = { route: 'primary', visit: 'info', base: 'secondary', off: 'secondary', maintenance: 'warning' }

export const COVERAGE_STATES = ['covered', 'missing', 'late', 'none']
/** Badge (Soft) variant + start icon per coverage state (brief §4). */
export const COVERAGE_BADGE = {
  covered: { variant: 'success', icon: 'tick-circle' },
  missing: { variant: 'warning', icon: 'danger' },
  late: { variant: 'warning', icon: 'clock' },
  none: { variant: 'destructive', icon: 'close-circle' },
}
/** Coverage filter on Visits («كل التغطية»). */
export const COVERAGE_FILTERS = ['all', ...COVERAGE_STATES]

/** Kit catalogue (kits.json carries the names); the three last are ambulance kits (seed only, not drawn). */
export const KIT_IDS = ['nursing-bag', 'wound-kit', 'iv-kit', 'sample-kit', 'sample-cooler', 'physio-kit', 'stretcher', 'oxygen', 'aed']
export const AMBULANCE_KITS = ['stretcher', 'oxygen', 'aed']
export const DOC_KEYS = ['registration', 'insurance', 'inspection']
/** A vehicle document shows the warning (and raises vehicle.docDue) this many days before it runs out. */
export const DOC_DUE_DAYS = 30
export const VISITS_PER_DAY = Array.from({ length: 12 }, (_, i) => i + 1)
export const VEHICLE_CODE_RE = /^HC-\d{2,3}$/

/** A stop that hasn't started is planned to arrive this many minutes before its time (Figma: 2:30 → «توصل 2:25 م»). */
export const PLAN_EARLY_MIN = 5

const DAY = 86400000
const dayDiff = (from, to) => Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / DAY)

/** 'HC-05' → next free code ('HC-06'), two digits at least. */
export function nextVehicleCode(vehicles = []) {
  const n = vehicles.reduce((m, v) => Math.max(m, Number(String(v.code).replace(/\D/g, '')) || 0), 0) + 1
  return `HC-${String(n).padStart(2, '0')}`
}

// ── Vehicle state on a date ──────────────────────────────────────────────────────────────────────────────────────
/** Out of service on `date` (outOfService.until is the last day it's out, inclusive; no until = open-ended). */
export const outOfServiceOn = (vehicle, date) => Boolean(vehicle?.outOfService && (!vehicle.outOfService.until || date <= vehicle.outOfService.until))
/** Days left until a document date (negative = expired). */
export const daysLeft = (date, today) => (date ? dayDiff(today, date) : null)
/** Documents due within DOC_DUE_DAYS (expired ones too), nearest first → [{ key, date, days }]. */
export function docsDue(vehicle, today, within = DOC_DUE_DAYS) {
  return DOC_KEYS.map((key) => ({ key, date: vehicle?.docs?.[key] ?? null, days: daysLeft(vehicle?.docs?.[key], today) }))
    .filter((d) => d.date && d.days <= within)
    .sort((a, b) => a.days - b.days || DOC_KEYS.indexOf(a.key) - DOC_KEYS.indexOf(b.key))
}

/** The vehicle's row for `date` in vehicleDays (or null). */
export const dayOf = (days, code, date) => (days ?? []).find((d) => d.vehicleCode === code && d.date === date) ?? null

/** Today's latest kit check of a vehicle (by `at`; on equal times the one written last wins — the demo clock stands still), or null. */
export function latestKitCheck(kitChecks, code, date) {
  let best = null
  for (const c of kitChecks ?? []) {
    if (c.vehicleCode === code && c.date === date && (!best || String(c.at) >= String(best.at))) best = c
  }
  return best
}
/**
 * Each of the vehicle's kits on `date`: 'ok' (today's latest check says ok) · 'missing' (flagged) · 'unchecked' (no
 * check today, or the check didn't list it). Only 'ok' counts as on board.
 */
export function kitStates(vehicle, kitChecks, date) {
  const check = latestKitCheck(kitChecks, vehicle?.code, date)
  return Object.fromEntries((vehicle?.kitIds ?? []).map((k) => [k, check?.items?.[k] === 'ok' ? 'ok' : check?.items?.[k] === 'missing' ? 'missing' : 'unchecked']))
}
export const kitsOnBoard = (vehicle, kitChecks, date) => new Set(Object.entries(kitStates(vehicle, kitChecks, date)).filter(([, s]) => s === 'ok').map(([k]) => k))
/**
 * Kits that count for coverage on `date`: today = only what today's check says ok; any other day nobody has checked
 * yet, so the kits the vehicle carries count (the morning check decides on the day).
 */
export const kitsOkOn = (vehicle, kitChecks, date, now) =>
  now && String(now).slice(0, 10) !== date ? new Set(vehicle?.kitIds ?? []) : kitsOnBoard(vehicle, kitChecks, date)

/** May this person do the service? Drivers never count. */
export const canDoService = (prac, serviceId) => Boolean(prac && prac.type !== 'driver' && (prac.serviceIds ?? []).includes(serviceId))
/** Crew ids of the vehicle on `date`: the day row's crew, else the default crew. */
export const crewIdsOn = (vehicle, day) => (day?.crew ?? vehicle?.defaultCrew ?? []).slice()
/** Working crew on `date`: crew ids → practitioners, without anyone on leave or paused. */
export function workingCrew(vehicle, day, practitioners, date) {
  const byId = new Map((practitioners ?? []).map((p) => [p.id, p]))
  return crewIdsOn(vehicle, day).map((id) => byId.get(id)).filter((p) => p && !onLeave(p, date) && !p.paused)
}
/** The vehicle a practitioner rides on `date` (day crew first, then default crew of vehicles without a day row). */
export function vehicleOfPractitioner(pracId, { vehicles, days, date }) {
  const usable = (vehicles ?? []).filter((v) => !outOfServiceOn(v, date))
  return usable.find((v) => dayOf(days, v.code, date)?.crew?.includes(pracId)) ?? usable.find((v) => !dayOf(days, v.code, date) && (v.defaultCrew ?? []).includes(pracId)) ?? null
}

// ── Route + ETAs ──────────────────────────────────────────────────────────────────────────────────────────────────
const isClosed = (v) => CLOSED_VISIT.includes(v.status)
const gridOf = (districts, id) => (districts instanceof Map ? districts.get(id) : (districts ?? []).find((d) => d.id === id))?.grid ?? null

/** The vehicle's visits on `date`, in route order (routeOrder first, then the rest by time). Cancelled ones dropped. */
export function routeOf(vehicle, day, visits, date) {
  const mine = (visits ?? []).filter((v) => v.vehicleCode === vehicle.code && v.date === date && v.status !== 'cancelled')
  const order = day?.routeOrder ?? []
  const pos = (v) => {
    const i = order.indexOf(v.id)
    return i === -1 ? Number.MAX_SAFE_INTEGER : i
  }
  return mine.sort((a, b) => pos(a) - pos(b) || a.time.localeCompare(b.time) || a.id.localeCompare(b.id))
}

/**
 * ETAs along an ordered route → Map visitId → { etaMin, lateMin, startMin, endMin, locked }.
 * Closed stops end when they ended; in-session ends after its duration; on the way = its live ETA; assigned-and-late =
 * time + lateMin (all from the field snapshot, as the rest of Home care). Later stops: planned to arrive PLAN_EARLY_MIN
 * before their time, or as soon as the previous stop ends + the drive (straight-line km at SPEED_KMH), whichever is
 * later; the visit starts at max(arrival, visit time). On another day than `now` nothing has started yet.
 * `locked` = done or current (in session / on the way): the Reorder dialog can't move them.
 */
export function routeEtas(route, { districts, now = null, date, startGrid = null }) {
  const today = now && String(now).slice(0, 10) === date
  const nowMin = today ? toMin(hhmmOf(now)) : null
  const out = new Map()
  let cursor = null
  let pos = startGrid
  for (const v of route) {
    const due = toMin(v.time)
    const dur = v.durationMin ?? 60
    const grid = gridOf(districts, v.districtId)
    if (isClosed(v)) {
      const end = v.doneAt && String(v.doneAt).slice(0, 10) === date ? toMin(hhmmOf(v.doneAt)) : due + dur
      out.set(v.id, { etaMin: null, lateMin: 0, startMin: due, endMin: end, locked: true })
      cursor = Math.max(cursor ?? end, end)
      pos = grid ?? pos
      continue
    }
    if (v.status === 'in-session') {
      const start = v.field?.arrivedAt ? toMin(hhmmOf(v.field.arrivedAt)) : due
      const end = Math.max(nowMin ?? 0, start + dur)
      out.set(v.id, { etaMin: start, lateMin: Math.max(0, start - due), startMin: start, endMin: end, locked: true })
      cursor = end
      pos = grid ?? pos
      continue
    }
    if (v.status === 'on-the-way' || (v.status === 'assigned' && lateMinOf(v) > 0)) {
      const eta = v.status === 'on-the-way' && v.field?.etaAt ? toMin(hhmmOf(v.field.etaAt)) : due + lateMinOf(v)
      const late = Math.max(lateMinOf(v), eta - due, 0)
      const start = Math.max(eta, due)
      out.set(v.id, { etaMin: eta, lateMin: late, startMin: start, endMin: start + dur, locked: v.status === 'on-the-way' })
      cursor = start + dur
      pos = grid ?? pos
      continue
    }
    // Not started: planned a few minutes early, unless the previous stop (or now, from where the vehicle is) runs past.
    const from = cursor ?? nowMin
    const drive = pos && grid ? etaMinutes(kmBetween(pos, grid)) : 0
    const earliest = from == null ? null : Math.max(from, nowMin ?? from) + drive
    const eta = Math.max(due - PLAN_EARLY_MIN, earliest ?? 0)
    const start = Math.max(eta, due)
    out.set(v.id, { etaMin: eta, lateMin: Math.max(0, eta - due), startMin: start, endMin: start + dur, locked: false })
    cursor = start + dur
    pos = grid ?? pos
  }
  return out
}

// ── Coverage of one visit ─────────────────────────────────────────────────────────────────────────────────────────
/**
 * coverageOf(visit, { vehicle, kitsOk: Set, crew: [prac], service: { kitIds }, eta: { etaMin, lateMin } | null, date })
 * → { state, missing ('service'|'kit'|'crew'|null), what (kit id | service id | null), lateMin, eta ('HH:MM'|null),
 *     checks: { service, kit, crew, time } (booleans; null when there is no vehicle) }
 * Done visits keep the coverage they finished with: covered, closed: true (Figma D2). Cancelled / not-home → null.
 */
export function coverageOf(visit, { vehicle = null, kitsOk = new Set(), crew = [], service = null, eta = null, date = visit?.date } = {}) {
  if (!visit || visit.status === 'cancelled' || visit.status === 'not-home') return null
  if (visit.status === 'done') {
    return { state: 'covered', missing: null, what: null, lateMin: 0, eta: null, closed: true, checks: { service: true, kit: true, crew: true, time: true } }
  }
  if (!vehicle || outOfServiceOn(vehicle, date)) {
    return { state: 'none', missing: null, what: null, lateMin: 0, eta: null, checks: { service: null, kit: null, crew: null, time: null } }
  }
  const needed = service?.kitIds ?? []
  const lackKit = needed.find((k) => !(vehicle.kitIds ?? []).includes(k) || !kitsOk.has(k)) ?? null
  const lateMin = Math.max(0, Math.round(eta?.lateMin ?? 0))
  const checks = {
    service: (vehicle.serviceIds ?? []).includes(visit.serviceId),
    kit: !lackKit,
    crew: crew.some((p) => canDoService(p, visit.serviceId)),
    time: lateMin === 0,
  }
  const base = { lateMin, eta: eta?.etaMin != null ? fromMin(eta.etaMin) : null, checks }
  if (!checks.service) return { state: 'missing', missing: 'service', what: visit.serviceId, ...base }
  if (!checks.kit) return { state: 'missing', missing: 'kit', what: lackKit, ...base }
  if (!checks.crew) return { state: 'missing', missing: 'crew', what: null, ...base }
  if (!checks.time) return { state: 'late', missing: null, what: null, ...base }
  return { state: 'covered', missing: null, what: null, ...base }
}

/**
 * Everything for one date in one pass: { byVisit: Map visitId → coverage, byVehicle: Map code → { vehicle, day, crew,
 * route, etas, kits, kitsOk, status, load, summary } }.
 * ctx: { vehicles, days, kitChecks, practitioners, services, visits, districts, now, date }.
 * Unassigned open visits (no vehicleCode) → 'none'. Visits on other dates aren't in the result.
 */
export function coverageForDate(ctx) {
  const { vehicles = [], days = [], kitChecks = [], practitioners = [], services = [], visits = [], districts = [], now = null, date } = ctx
  const svc = new Map(services.map((s) => [s.id, s]))
  const pracById = new Map(practitioners.map((p) => [p.id, p]))
  const byVehicle = new Map()
  const byVisit = new Map()
  for (const vehicle of vehicles) {
    const day = dayOf(days, vehicle.code, date)
    const crew = workingCrew(vehicle, day, practitioners, date)
    const route = routeOf(vehicle, day, visits, date)
    const drivesId = day?.location?.practitionerId ?? crew[0]?.id ?? null
    const startGrid = pracById.get(drivesId)?.location?.grid ?? null
    const etas = routeEtas(route, { districts, now, date, startGrid })
    const kitsOk = kitsOkOn(vehicle, kitChecks, date, now)
    for (const v of route) {
      const cov = coverageOf(v, { vehicle, kitsOk, crew, service: svc.get(v.serviceId), eta: etas.get(v.id), date })
      if (cov) byVisit.set(v.id, cov)
    }
    const status = vehicleStatus(vehicle, { day, crew, route, date })
    byVehicle.set(vehicle.code, {
      vehicle, day, crew, route, etas, kits: kitStates(vehicle, kitChecks, date), kitsOk, status,
      load: { count: route.length, of: vehicle.visitsPerDay ?? null },
      summary: routeSummary(route.map((v) => byVisit.get(v.id)).filter((c) => c && !c.closed)),
    })
  }
  for (const v of visits) {
    if (v.date !== date || byVisit.has(v.id) || isClosed(v)) continue
    const known = v.vehicleCode && byVehicle.has(v.vehicleCode)
    byVisit.set(v.id, known ? coverageOf(v, { vehicle: null }) : coverageOf(v, {}))
  }
  return { byVisit, byVehicle }
}

/**
 * Vehicle status on `date`: maintenance (out of service) · off (no working crew) · visit (a stop in session) · route
 * (started, or a stop on the way, with stops left) · base.
 */
export function vehicleStatus(vehicle, { day, crew, route, date }) {
  if (outOfServiceOn(vehicle, date)) return 'maintenance'
  if (!crew.length) return 'off'
  if (route.some((v) => v.status === 'in-session')) return 'visit'
  const open = route.filter((v) => !isClosed(v))
  if (open.length && (day?.startedAt || route.some((v) => v.status === 'on-the-way'))) return 'route'
  return 'base'
}

/**
 * One line for a vehicle's open visits (list column «التغطية»): 'none' (no visits) · 'missing' (n) · 'late' (max min) ·
 * 'covered'. Missing wins over late.
 */
export function routeSummary(coverages) {
  const open = coverages.filter(Boolean)
  if (!open.length) return { state: 'empty', count: 0, lateMin: 0 }
  const missing = open.filter((c) => c.state === 'missing' || c.state === 'none').length
  if (missing) return { state: 'missing', count: missing, lateMin: 0 }
  const late = open.filter((c) => c.state === 'late')
  if (late.length) return { state: 'late', count: late.length, lateMin: Math.max(...late.map((c) => c.lateMin)) }
  return { state: 'covered', count: open.length, lateMin: 0 }
}

// ── Change vehicle / auto-assign ─────────────────────────────────────────────────────────────────────────────────
/** Reasons a vehicle can't take a visit, in the order the Change vehicle dialog explains them. */
export const VEHICLE_BLOCKS = ['current', 'maintenance', 'service', 'kit', 'crew', 'off']

/**
 * Every vehicle of the visit's branch against one visit → [{ code, ok, reason (VEHICLE_BLOCKS | null), coverage, crew }]:
 * the visit is put on each vehicle's route (by its time) and checked as if it were there. ok = covered or late
 * (late shows its ETA); can-cover rows first (covered before late, earliest ETA), then the rest in code order.
 */
export function vehicleCandidates(visit, ctx) {
  const { vehicles = [], days = [], kitChecks = [], practitioners = [], services = [], visits = [], districts = [], now = null } = ctx
  const date = visit.date
  const service = services.find((s) => s.id === visit.serviceId) ?? null
  const rows = vehicles
    .filter((v) => !visit.branchId || v.branchId === visit.branchId)
    .map((vehicle) => {
      const day = dayOf(days, vehicle.code, date)
      const crew = workingCrew(vehicle, day, practitioners, date)
      if (vehicle.code === visit.vehicleCode) return { code: vehicle.code, ok: false, reason: 'current', coverage: null, crew }
      if (outOfServiceOn(vehicle, date)) return { code: vehicle.code, ok: false, reason: 'maintenance', coverage: null, crew }
      const moved = { ...visit, vehicleCode: vehicle.code }
      const others = visits.filter((v) => v.id !== visit.id)
      const route = routeOf(vehicle, null, [...others, moved], date)
      const ordered = day?.routeOrder ? routeOf(vehicle, { ...day, routeOrder: insertByTime(day.routeOrder, route, moved) }, [...others, moved], date) : route
      const drivesId = day?.location?.practitionerId ?? crew[0]?.id ?? null
      const startGrid = practitioners.find((p) => p.id === drivesId)?.location?.grid ?? null
      const etas = routeEtas(ordered, { districts, now, date, startGrid })
      const coverage = coverageOf(moved, { vehicle, kitsOk: kitsOkOn(vehicle, kitChecks, date, now), crew, service, eta: etas.get(visit.id), date })
      const reason = !crew.length ? 'off' : coverage.missing
      return { code: vehicle.code, ok: coverage.state === 'covered' || coverage.state === 'late', reason: coverage.state === 'covered' || coverage.state === 'late' ? null : reason, coverage, crew }
    })
  const rank = (r) => (r.ok ? (r.coverage.state === 'covered' ? 0 : 1) : 2)
  return rows.sort((a, b) => rank(a) - rank(b) || (a.ok && b.ok ? toMin(a.coverage.eta ?? '23:59') - toMin(b.coverage.eta ?? '23:59') : 0) || a.code.localeCompare(b.code))
}
/** routeOrder with `moved` placed before the first later-timed stop. */
function insertByTime(order, route, moved) {
  const rest = order.filter((id) => id !== moved.id)
  const byId = new Map(route.map((v) => [v.id, v]))
  const i = rest.findIndex((id) => byId.get(id) && byId.get(id).time > moved.time)
  return i === -1 ? [...rest, moved.id] : [...rest.slice(0, i), moved.id, ...rest.slice(i)]
}

/** The practitioner of the vehicle's crew who'll do the visit when it moves: the current one if in the crew, else the first who can. */
export function crewFor(visit, crew) {
  if (crew.some((p) => p.id === visit.practitionerId && canDoService(p, visit.serviceId))) return visit.practitionerId
  return crew.find((p) => canDoService(p, visit.serviceId))?.id ?? null
}

// ── Reorder ───────────────────────────────────────────────────────────────────────────────────────────────────────
/**
 * Visits whose arrival time (ETA) changes when a route is reordered (only they get a new SMS / WhatsApp, Q4):
 * [{ visitId, from: 'HH:MM', to: 'HH:MM' }]. `before` / `after` = routeEtas maps; locked and closed stops never count.
 */
export function etaChanges(before, after) {
  const out = []
  for (const [id, a] of after) {
    const b = before.get(id)
    if (!b || a.locked || a.etaMin == null || b.etaMin == null) continue
    if (a.etaMin !== b.etaMin) out.push({ visitId: id, from: fromMin(b.etaMin), to: fromMin(a.etaMin) })
  }
  return out
}
/** A new order is valid when it holds exactly the same stops and keeps the locked ones (done / current) where they were. */
export function validReorder(route, etas, order) {
  const ids = route.map((v) => v.id)
  if (order.length !== ids.length || new Set(order).size !== ids.length || order.some((id) => !ids.includes(id))) return false
  return ids.every((id, i) => !etas.get(id)?.locked || order[i] === id)
}

/** Kit pairs shown as ONE row when a vehicle carries both (Figma D6). */
export const KIT_PAIRS = [{ id: 'sample-pair', ids: ['sample-kit', 'sample-cooler'] }]

/**
 * Display rows for a list of kit ids: pairs merged when both are present. → [{ id, ids }]
 * The pair row's state = worst of its members (missing > unchecked > ok) via kitRowState.
 */
export function kitRows(kitIds = []) {
  const rows = []
  const used = new Set()
  for (const id of kitIds) {
    if (used.has(id)) continue
    const pair = KIT_PAIRS.find((p) => p.ids.includes(id) && p.ids.every((k) => kitIds.includes(k)))
    if (pair) { pair.ids.forEach((k) => used.add(k)); rows.push({ id: pair.id, ids: pair.ids }) } else { used.add(id); rows.push({ id, ids: [id] }) }
  }
  return rows
}

export function kitRowState(row, states) {
  const s = row.ids.map((k) => states?.[k] ?? 'unchecked')
  return s.includes('missing') ? 'missing' : s.includes('unchecked') ? 'unchecked' : 'ok'
}

/** Short-name key for a missing kit (`what`): the pair id when the service needs the whole pair. */
export function kitShortId(kitId, neededIds = []) {
  const pair = KIT_PAIRS.find((p) => p.ids.includes(kitId) && p.ids.every((k) => neededIds.includes(k)))
  return pair ? pair.id : kitId
}
