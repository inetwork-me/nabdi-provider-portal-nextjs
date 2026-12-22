import 'server-only'
import { nowFor } from './clock'
import { can } from '@/lib/domain/roles'
import { fromMin, hhmmOf, SERVICE_KEY } from '@/lib/domain/homecare'
import { DOC_KEYS, VEHICLE_STATUSES, VEHICLE_TYPES, VISITS_PER_DAY, docsDue, latestKitCheck, nextVehicleCode } from '@/lib/domain/coverage'
import { plateSearchText } from '@/lib/domain/plate'
import { homeCareClosing } from './homecare-actions'
import { hcScope, lookupsWithCoverage, ownPractitioner, readHomeCare, requireHomeCare, requireHomeCareTab, vehicleAccess } from './homecare'
import { coverageView, crewRows, docsOf, kitRowsOf, kitView, personSlim, vehicleOfPrac, vehicleSlim, whoView } from './vehicle-views'

/**
 * v1.2 vehicle reads (brief §7.1–7.3, map §3.3). Every number is computed from the store (vehicles, vehicleDays, kits,
 * kitChecks, visits) with lib/domain/coverage.js. Patients: name / initials / sex only (never contacts).
 * Roles: admin + coordinator = full (Vehicles tab); field = their own vehicle today only (vehicleDetail, mode 'field');
 * everyone else: no vehicles (tab hidden, refused like any other tab).
 */

const today = (s) => nowFor(s.settings).slice(0, 10)
const STATUS_FILTERS = ['all', ...VEHICLE_STATUSES]
const TYPE_FILTERS = ['all', ...VEHICLE_TYPES]

/** Home services of the scope (the Add / Edit sheet «الخدمات اللي تغطيها», Services filter): [{ id, branchId, key, name, status, kitIds }]. */
function homeServices(data, branchIds) {
  const ids = new Set(branchIds)
  return data.services
    .filter((x) => x.visitType === 'home' && ids.has(x.branchId) && !x.deletedAt)
    .map((x) => ({ id: x.id, branchId: x.branchId, key: SERVICE_KEY[x.id] ?? null, name: x.name, status: x.status, kitIds: x.kitIds ?? [] }))
}

/** One list row / card. */
function vehicleRow(b, L, date) {
  const v = b.vehicle
  return {
    ...vehicleSlim(v), status: b.status, crew: crewRows(v, b.day, L.practitioners, date), serviceIds: v.serviceIds ?? [],
    extras: v.extras ?? [], load: b.load, summary: b.summary, docsDue: docsDue(v, date).map((d) => ({ key: d.key, date: d.date, days: d.days })),
    outOfService: v.outOfService && b.status === 'maintenance' ? { until: v.outOfService.until ?? null, reason: v.outOfService.reason ?? null } : null,
    href: `/home-care/vehicles/${v.code}`,
  }
}

/**
 * vehiclesPage(s, { q, status = 'all', type = 'all', serviceId = 'all' }) →
 * { stats: { out, total, maintenanceCode, covered, withVehicle, attention, late, missing, kitMissing (caption: kit only), docsDue, nearestDoc{ code, key, date } | null },
 *   rows[vehicleRow], total, shown, q, status, type, serviceId,
 *   facets{ statuses, types, services[{ id, key, name }] }, branch{ id, name } | null (caption «فرع العزيزية»),
 *   rights{ add, edit, kitCheck, outOfService }, reasons{ add: null | 'closing' } }
 * Stats are over every vehicle in scope (not the filtered rows); the caption counts the filtered rows.
 */
export async function vehiclesPage(s, { q = '', status = 'all', type = 'all', serviceId = 'all' } = {}) {
  await requireHomeCareTab(s, 'vehicles')
  const data = await readHomeCare()
  const date = today(s)
  const L = lookupsWithCoverage(s, data, date)
  L.practitioners = data.practitioners
  const all = [...L.C.byVehicle.values()].sort((a, b) => a.vehicle.code.localeCompare(b.vehicle.code))
  const todays = data.visits.filter((v) => v.date === date && v.vehicleCode && L.C.byVehicle.has(v.vehicleCode) && v.status !== 'cancelled')
  const covs = todays.map((v) => L.C.byVisit.get(v.id)).filter(Boolean)
  const late = covs.filter((c) => c.state === 'late').length
  const missing = covs.filter((c) => c.state === 'missing' || c.state === 'none').length
  const due = all.flatMap((b) => docsDue(b.vehicle, date).map((d) => ({ code: b.vehicle.code, key: d.key, date: d.date, days: d.days }))).sort((a, b) => a.days - b.days || a.code.localeCompare(b.code))
  const stats = {
    out: all.filter((b) => b.status === 'route' || b.status === 'visit').length, total: all.length,
    maintenanceCode: all.find((b) => b.status === 'maintenance')?.vehicle.code ?? null,
    covered: covs.filter((c) => c.state === 'covered').length, withVehicle: todays.length,
    attention: late + missing, late, missing, kitMissing: covs.filter((c) => c.state === 'missing' && c.missing === 'kit').length, docsDue: due.length, nearestDoc: due[0] ? { code: due[0].code, key: due[0].key, date: due[0].date } : null,
  }
  const st = STATUS_FILTERS.includes(status) ? status : 'all'
  const ty = TYPE_FILTERS.includes(type) ? type : 'all'
  const svc = serviceId && serviceId !== 'all' ? String(serviceId) : 'all'
  const needle = String(q ?? '').trim().toLowerCase().replace(/\s+/g, ' ')
  const rows = all.filter((b) => {
    if (st !== 'all' && b.status !== st) return false
    if (ty !== 'all' && b.vehicle.type !== ty) return false
    if (svc !== 'all' && !(b.vehicle.serviceIds ?? []).includes(svc)) return false
    if (needle) {
      const hay = `${b.vehicle.code.toLowerCase()} ${plateSearchText(b.vehicle.plate)}`
      if (!hay.includes(needle) && !hay.includes(needle.replace(/ /g, ''))) return false
    }
    return true
  })
  const scope = hcScope(s)
  const branchId = s.branch?.id && scope.includes(s.branch.id) ? s.branch.id : scope.length === 1 ? scope[0] : null
  const branch = branchId ? s.branches.find((b) => b.id === branchId) : null
  const manage = can(s.role, 'vehicle-add')
  const closing = branchId ? homeCareClosing(s, branchId) : scope.every((id) => homeCareClosing(s, id))
  return {
    stats, rows: rows.map((b) => vehicleRow(b, L, date)), total: all.length, shown: rows.length,
    q: String(q ?? ''), status: st, type: ty, serviceId: svc,
    facets: { statuses: STATUS_FILTERS, types: TYPE_FILTERS, services: homeServices(data, scope).map(({ id, key, name }) => ({ id, key, name })) },
    branch: branch ? { id: branch.id, name: branch.short ?? branch.name } : null,
    rights: { add: manage && !closing, edit: manage, kitCheck: can(s.role, 'vehicle-kit-check'), outOfService: manage, changeVehicle: can(s.role, 'vehicle-change') },
    reasons: { add: !manage ? 'role' : closing ? 'closing' : null },
  }
}

/**
 * vehicleDetail(s, code) → null (notFound: not in scope; field: not their vehicle today) or
 * { mode: 'manage' | 'field',
 *   vehicle: vehicleSlim + { model, visitsPerDay, serviceIds, extras, kitIds, defaultCrew, driver{ name, mobileMasked } | null,
 *            docs, outOfService, branch{ id, name } },
 *   day: { startedAt, startTime: 'HH:MM' | null, status },
 *   coverage: routeSummary, crew[crewRows], services[{ id, key, name }],
 *   route[{ no, visitId, time, status, patient{ name, initials, sex }, serviceKey, serviceName, district{ id, name },
 *          eta: 'HH:MM' | null, lateMin, doneAt: 'HH:MM' | null, locked, current, coverage (coverageView) }],
 *   map{ pins[{ key, kind: 'vehicle'|'stop'|'base', x, y, label }], source: person | null },
 *   kits[kitRowsOf], lastCheck{ at, time, by } | null, report{ at, time, by, note } | null (today's latest flagged check),
 *   docs[{ key, date, daysLeft, due }], dueWarning{ key, date, daysLeft } | null (manage only),
 *   note: { tone: 'info', kind: 'canCover', from, visitId, patient, time, eta, kit } | { tone: 'warning', kind: 'missing', visitId,
 *          patient, time, kit } | null (manage only),
 *   rights{ edit, kitCheck, reorder, outOfService, backInService, changeVehicle } }
 */
export async function vehicleDetail(s, code) {
  await requireHomeCare(s)
  const a = vehicleAccess(s)
  if (a === 'none') return null
  const data = await readHomeCare()
  const date = today(s)
  const L = lookupsWithCoverage(s, data, date)
  const b = L.C.byVehicle.get(String(code))
  if (!b) return null
  const v = b.vehicle
  if (a === 'own') {
    const me = ownPractitioner(s, data.practitioners)
    if (!me || !b.crew.some((p) => p.id === me.id) && !(b.day?.crew ?? v.defaultCrew ?? []).includes(me.id)) return null
  }
  const manage = a === 'full'
  const routeRows = b.route.map((visit, i) => {
    const e = b.etas.get(visit.id)
    const pt = L.patient.get(visit.patientId)
    const d = L.district.get(visit.districtId)
    return {
      no: i + 1, visitId: visit.id, time: visit.time, status: visit.status,
      patient: pt ? { name: pt.name, initials: pt.initials, sex: pt.sex } : null,
      serviceKey: SERVICE_KEY[visit.serviceId] ?? null, serviceName: L.service.get(visit.serviceId)?.name ?? null,
      district: d ? { id: d.id, name: d.name } : null, pin: d?.pin ?? null,
      eta: e?.etaMin != null ? fromMin(e.etaMin) : null, lateMin: e?.lateMin ?? 0, doneAt: visit.doneAt ? hhmmOf(visit.doneAt) : null,
      locked: Boolean(e?.locked), current: visit.status === 'in-session' || visit.status === 'on-the-way',
      coverage: coverageView(visit, L.C, L, { withFix: manage }),
    }
  })
  const branchRow = s.branches.find((x) => x.id === v.branchId)
  const base = L.district.get(branchRow?.districtId ?? v.branchId)
  const sourceId = b.day?.location?.practitionerId ?? b.crew[0]?.id ?? null
  const source = data.practitioners.find((p) => p.id === sourceId)
  const pins = []
  if (base?.pin) pins.push({ key: 'base', kind: 'base', x: base.pin.x, y: base.pin.y, label: true })
  for (const r of routeRows) if (r.pin && !['done', 'cancelled', 'not-home'].includes(r.status)) pins.push({ key: r.visitId, kind: 'stop', x: r.pin.x, y: r.pin.y, label: String(r.no), name: r.patient?.name ?? null, current: r.current })
  if (source?.location?.pin && (b.status === 'route' || b.status === 'visit')) pins.push({ key: v.code, kind: 'vehicle', x: source.location.pin.x, y: source.location.pin.y, label: v.code })
  const check = latestKitCheck(data.kitChecks ?? [], v.code, date)
  const docs = docsOf(v, date)
  const nearest = docs.filter((d) => d.due).sort((x, y) => x.daysLeft - y.daysLeft)[0] ?? null
  return {
    mode: manage ? 'manage' : 'field',
    vehicle: {
      ...vehicleSlim(v), visitsPerDay: v.visitsPerDay ?? null, serviceIds: v.serviceIds ?? [], extras: v.extras ?? [], kitIds: v.kitIds ?? [],
      defaultCrew: v.defaultCrew ?? [], driver: v.driver ? { name: v.driver.name, mobileMasked: v.driver.mobileMasked ?? null } : null,
      docs: v.docs ?? {}, outOfService: v.outOfService ?? null,
      branch: branchRow ? { id: branchRow.id, name: branchRow.short ?? branchRow.name } : null,
    },
    day: { startedAt: b.day?.startedAt ?? null, startTime: hhmmOf(b.day?.startedAt) ?? null, status: b.status },
    coverage: b.summary,
    crew: crewRows(v, b.day, data.practitioners, date),
    services: (v.serviceIds ?? []).map((id) => ({ id, key: SERVICE_KEY[id] ?? null, name: L.service.get(id)?.name ?? null })),
    route: routeRows.map(({ pin, ...r }) => r),
    map: { pins, source: personSlim(source) },
    kits: kitRowsOf(v, data.kitChecks ?? [], date, L),
    lastCheck: check ? { at: check.at, time: hhmmOf(check.at), by: whoView(check.by, L) } : null,
    report: check && Object.values(check.items ?? {}).includes('missing') ? { at: check.at, time: hhmmOf(check.at), by: whoView(check.by, L), note: check.note ?? null } : null,
    docs,
    dueWarning: manage && nearest ? { key: nearest.key, date: nearest.date, daysLeft: nearest.daysLeft } : null,
    note: manage ? noteFor(v.code, b, L) : null,
    rights: {
      edit: manage && can(s.role, 'vehicle-add'), kitCheck: b.status !== 'maintenance' && (manage || a === 'own'),
      reorder: manage && can(s.role, 'vehicle-change') && routeRows.filter((r) => !r.locked).length > 1,
      outOfService: manage && can(s.role, 'vehicle-add') && b.status !== 'maintenance', backInService: manage && can(s.role, 'vehicle-add') && b.status === 'maintenance',
      changeVehicle: manage && can(s.role, 'vehicle-change'),
    },
  }
}

/** The coverage note of a vehicle page (§7.2): its own missing stop first (Warning), else another vehicle's stop it can fix (Info). */
function noteFor(code, b, L) {
  const patientOf = (visit) => {
    const p = L.patient.get(visit.patientId)
    return p ? { name: p.name, initials: p.initials, sex: p.sex } : null
  }
  for (const visit of b.route) {
    const c = coverageView(visit, L.C, L, { withFix: false })
    if (c && c.state === 'missing') return { tone: 'warning', kind: 'missing', visitId: visit.id, patient: patientOf(visit), time: visit.time, kit: c.kit, missing: c.missing }
  }
  for (const [other, ob] of L.C.byVehicle) {
    if (other === code) continue
    for (const visit of ob.route) {
      const c = L.C.byVisit.get(visit.id)
      if (!c || c.state !== 'missing') continue
      const view = coverageView(visit, L.C, L)
      if (view?.fix?.code === code) return { tone: 'info', kind: 'canCover', from: other, visitId: visit.id, patient: patientOf(visit), time: visit.time, eta: view.fix.eta, kit: view.kit }
    }
  }
  return null
}

/**
 * vehicleFormOptions(s) → Add / Edit vehicle sheet options (manage only; null otherwise):
 * { nextCode, types, visitsPerDay, branches[{ id, name }], services[{ id, key, name, status, kitIds, branchId? }],
 *   kits[kit] (catalogue, the ambulance kits flagged), practitioners[{ ...person, serviceIds, branchId }] (no drivers),
 *   docKeys, today }
 */
export async function vehicleFormOptions(s) {
  await requireHomeCare(s)
  if (!can(s.role, 'vehicle-add')) return null
  const data = await readHomeCare()
  const scope = hcScope(s)
  const ids = new Set(scope)
  return {
    nextCode: nextVehicleCode(data.vehicles), types: VEHICLE_TYPES, visitsPerDay: VISITS_PER_DAY, docKeys: DOC_KEYS, today: today(s),
    branches: s.branches.filter((b) => ids.has(b.id) && !homeCareClosing(s, b.id)).map((b) => ({ id: b.id, name: b.short ?? b.name })),
    services: homeServices(data, scope),
    kits: (data.kits ?? []).filter((k) => !k.pair).map((k) => ({ ...kitView(k), ambulance: Boolean(k.ambulance) })),
    practitioners: data.practitioners.filter((p) => ids.has(p.branchId) && p.type !== 'driver').map((p) => ({ ...personSlim(p), serviceIds: p.serviceIds ?? [], branchId: p.branchId })),
  }
}

/** Edit sheet prefill for one vehicle (manage only) → null or the stored fields the sheet edits. */
export async function vehicleForm(s, code) {
  await requireHomeCare(s)
  if (!can(s.role, 'vehicle-add')) return null
  const data = await readHomeCare()
  const v = data.vehicles.find((x) => x.code === code && hcScope(s).includes(x.branchId))
  if (!v) return null
  return {
    code: v.code, type: v.type, model: v.model ?? null, plate: v.plate, branchId: v.branchId, visitsPerDay: v.visitsPerDay ?? null,
    serviceIds: v.serviceIds ?? [], kitIds: v.kitIds ?? [], defaultCrew: v.defaultCrew ?? [], docs: v.docs ?? {},
    driver: v.driver ? { name: v.driver.name, mobileMasked: v.driver.mobileMasked ?? null } : null,
  }
}

/** D9: a field user's own vehicle today (code) or null — /home-care/vehicles redirects there (or to Visits). */
export async function ownVehicleCode(s) {
  if (vehicleAccess(s) !== 'own') return null
  const data = await readHomeCare()
  const me = ownPractitioner(s, data.practitioners)
  if (!me) return null
  return vehicleOfPrac(me.id, data, today(s))?.code ?? null
}
