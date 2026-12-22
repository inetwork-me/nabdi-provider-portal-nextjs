import {
  coverageForDate, dayOf, docsDue, kitRowState, kitRows, kitShortId, kitStates, latestKitCheck, outOfServiceOn,
  vehicleCandidates, vehicleOfPractitioner, workingCrew,
} from '@/lib/domain/coverage'
import { latinOf } from '@/lib/domain/plate'
import { hhmmOf } from '@/lib/domain/homecare'

/**
 * v1.2 vehicle views shared by the Home care reads (homecare.js) and the vehicle reads (vehicles.js). No store access
 * here: callers pass the rows they read once (readHomeCare). Patients never carry contacts (same rule as Home care).
 *
 * Shapes the UI builds copy from (map §2):
 *   plate      { letters: 'ر س ع', number: '2307', latin: 'R S E' }
 *   vehicle    { code, type, plate, model{ar,en}|null, branchId }
 *   kit        { id, name{ar,en}, short{ar,en}, contents{ar,en}|null }   (id may be the display pair 'sample-pair')
 *   person     { id, name{ar,en}, initials, sex, profession?, type? }   (a practitioner, or a portal user)
 *   coverage   coverageOf() + { vehicleCode, kit: kit|null (the missing one, short name), report{ at, by: person }|null,
 *              crewName: person|null (someone in the crew who can do it), due: 'HH:MM',
 *              fix: { code, eta, practitioner: person, changesPractitioner } | null (best other vehicle, not covered only) }
 */

export const plateView = (p) => (p ? { letters: p.letters, number: p.number, latin: latinOf(p.letters) } : null)
export const vehicleSlim = (v) => (v ? { code: v.code, type: v.type, plate: plateView(v.plate), model: v.model ?? null, branchId: v.branchId } : null)
export const kitView = (k) => (k ? { id: k.id, name: k.name, short: k.short ?? k.name, contents: k.contents ?? null } : null)
export const personSlim = (p) => (p ? { id: p.id, name: p.name, initials: p.initials ?? null, sex: p.sex ?? null, profession: p.profession ?? null, type: p.type ?? null } : null)

/** Vehicle maps for one read: L.vehicle (code →), L.kit (id →, the pair row included). */
export function vehicleLookups(data) {
  return {
    vehicle: new Map((data.vehicles ?? []).map((v) => [v.code, v])),
    kit: new Map((data.kits ?? []).map((k) => [k.id, k])),
  }
}

/** Who did a kit check / an action: a practitioner id (field app) or a portal user id. */
export const whoView = (id, L) => personSlim(L.prac?.get(id) ?? L.user?.get(id) ?? null)

/** Kit (short-name aware) for a missing kit id, given the kits the service needs (pair → one row, D6). */
export const kitFor = (kitId, neededIds, L) => kitView(L.kit.get(kitShortId(kitId, neededIds ?? [])) ?? L.kit.get(kitId))

/** The coverage context for `date`: vehicles of `branchIds` only. */
export function coverageCtx(data, { date, now, branchIds = null }) {
  const ids = branchIds ? new Set(branchIds) : null
  return {
    vehicles: (data.vehicles ?? []).filter((v) => !ids || ids.has(v.branchId)),
    days: data.vehicleDays ?? [], kitChecks: data.kitChecks ?? [], practitioners: data.practitioners ?? [],
    services: data.services ?? [], visits: data.visits ?? [], districts: data.districts ?? [], now, date,
  }
}
/** coverageForDate on a ctx → { byVisit, byVehicle, ctx }. */
export function coverageFor(data, opts) {
  const ctx = coverageCtx(data, opts)
  return { ...coverageForDate(ctx), ctx }
}

/**
 * Coverage of one visit as the UI needs it (popover, visit card, badges), or null (other dates, cancelled, not-home).
 * `C` = coverageFor(...) of the visit's date. `withFix` computes the best other vehicle (Change vehicle's first can-cover).
 */
export function coverageView(v, C, L, { withFix = true } = {}) {
  const cov = C?.byVisit?.get(v.id)
  if (!cov) return null
  const svc = L.service.get(v.serviceId)
  const needed = svc?.kitIds ?? []
  const vehicle = v.vehicleCode ? L.vehicle.get(v.vehicleCode) : null
  const check = vehicle ? latestKitCheck(C.ctx.kitChecks, vehicle.code, C.ctx.date) : null
  const crew = vehicle ? (C.byVehicle.get(vehicle.code)?.crew ?? []) : []
  const doer = crew.find((p) => p.id === v.practitionerId && (p.serviceIds ?? []).includes(v.serviceId)) ?? crew.find((p) => p.type !== 'driver' && (p.serviceIds ?? []).includes(v.serviceId)) ?? null
  const kitId = cov.missing === 'kit' ? cov.what : needed[0] ?? null
  let fix = null
  if (withFix && !cov.closed && cov.state !== 'covered') {
    const best = vehicleCandidates(v, C.ctx).find((r) => r.ok)
    if (best) {
      const pid = best.crew.find((p) => p.id === v.practitionerId && (p.serviceIds ?? []).includes(v.serviceId))?.id ?? best.crew.find((p) => p.type !== 'driver' && (p.serviceIds ?? []).includes(v.serviceId))?.id ?? null
      fix = { code: best.code, eta: best.coverage?.eta ?? null, state: best.coverage?.state ?? null, practitioner: personSlim(L.prac.get(pid)), changesPractitioner: Boolean(pid && pid !== v.practitionerId) }
    }
  }
  return {
    ...cov, vehicleCode: v.vehicleCode ?? null, due: v.time,
    kit: kitId ? kitFor(kitId, needed, L) : null,
    report: cov.missing === 'kit' && check ? { at: check.at, time: hhmmOf(check.at), by: whoView(check.by, L), note: check.note ?? null } : null,
    lastCheck: check ? { at: check.at, time: hhmmOf(check.at), by: whoView(check.by, L) } : null,
    crewName: personSlim(doer),
    fix,
  }
}

/** Display kit rows of a vehicle on `date` (pairs merged, D6): [{ id, ids, kit, state: ok|missing|unchecked }]. */
export function kitRowsOf(vehicle, kitChecks, date, L) {
  const states = kitStates(vehicle, kitChecks, date)
  return kitRows(vehicle.kitIds ?? []).map((r) => ({ id: r.id, ids: r.ids, kit: kitView(L.kit.get(r.id)), state: kitRowState(r, states), items: r.ids.map((k) => ({ id: k, kit: kitView(L.kit.get(k)), state: states[k] })) }))
}

/** Crew of a vehicle on `date` as the UI shows it: [{ ...person, drives, onLeave, leaveUntil }] (the leave ones greyed out). */
export function crewRows(vehicle, day, practitioners, date) {
  const byId = new Map(practitioners.map((p) => [p.id, p]))
  const ids = day?.crew ?? vehicle.defaultCrew ?? []
  const working = new Set(workingCrew(vehicle, day, practitioners, date).map((p) => p.id))
  const drives = day?.location?.practitionerId ?? ids.find((id) => working.has(id)) ?? null
  return ids.map((id) => byId.get(id)).filter(Boolean).map((p) => ({
    ...personSlim(p), drives: p.id === drives && working.has(p.id), onLeave: !working.has(p.id),
    leaveUntil: p.leave?.to ?? p.leave?.until ?? null,
  }))
}

/** The vehicle a practitioner rides today (code + slim) or null. */
export function vehicleOfPrac(pracId, data, date) {
  // Crew on leave or paused don't ride today («—», B's report: Hind).
  const p = (data.practitioners ?? []).find((x) => x.id === pracId)
  if (p && (p.paused || (p.leave && p.leave.from <= date && date <= p.leave.to))) return null
  const v = vehicleOfPractitioner(pracId, { vehicles: data.vehicles ?? [], days: data.vehicleDays ?? [], date })
  return vehicleSlim(v)
}

/** Documents of a vehicle with days left and the due flag (≤ 30 days): [{ key, date, daysLeft, due }]. */
export function docsOf(vehicle, today) {
  const due = new Map(docsDue(vehicle, today).map((d) => [d.key, d.days]))
  return ['registration', 'insurance', 'inspection'].map((key) => {
    const date = vehicle.docs?.[key] ?? null
    const days = date ? Math.round((Date.parse(`${date}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86400000) : null
    return { key, date, daysLeft: days, due: due.has(key) }
  })
}

export { dayOf, outOfServiceOn }
