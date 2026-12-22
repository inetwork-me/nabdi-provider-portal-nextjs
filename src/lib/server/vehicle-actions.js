import 'server-only'
import { readCollection, updateCollection } from './store'
import { ActionError } from './http'
import { check, patchRow } from './booking-actions'
import { act, assertHomeCareOn, homeCareReadIds, notifyPatient, patchPlanSession, patientChannels } from './homecare-actions'
import { addNotification } from './notifications'
import { outbox } from './schedule-actions'
import { fromMin, hhmmOf, initialsOf, maskMobile, normalizeMobile } from '@/lib/domain/homecare'
import {
  DOC_KEYS, VEHICLE_TYPES, VISITS_PER_DAY, coverageForDate, crewFor, dayOf, docsDue, kitShortId, etaChanges, kitsOnBoard,
  nextVehicleCode, outOfServiceOn, routeEtas, routeOf, validReorder, vehicleCandidates, vehicleOfPractitioner, workingCrew,
} from '@/lib/domain/coverage'
import { isPlate, normalizeLetters, normalizePlateNumber, samePlate } from '@/lib/domain/plate'

/**
 * v1.2 vehicle actions (brief §9, map §3.4). Called inside actionRoute handlers (store lock held). Patient messages go
 * to the mock outbox (patient id + channels, never contacts); an arrival-time change goes by SMS + WhatsApp (SMS always,
 * never app-only). Every vehicle change on a visit appends an `activity` row. Errors carry codes the UI reads from
 * homeCare.errors.<code>.
 */

export const OOS_REASONS = ['maintenance', 'accident', 'other']
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const OPEN_ON_ROUTE = ['assigned', 'on-the-way', 'in-session']

/** Everything the vehicle rules need, read once under the lock. */
export async function readVehicleCtx() {
  const names = ['vehicles', 'vehicleDays', 'kits', 'kitChecks', 'visits', 'practitioners', 'services', 'districts', 'patients']
  const rows = await Promise.all(names.map((c) => readCollection(c)))
  return Object.fromEntries(names.map((n, i) => [n, rows[i]]))
}
/** coverage ctx (lib/domain/coverage) for `date`, vehicles of `branchIds`. */
export const covCtx = (ctx, { date, now, branchIds }) => ({
  vehicles: ctx.vehicles.filter((v) => !branchIds || branchIds.includes(v.branchId)), days: ctx.vehicleDays, kitChecks: ctx.kitChecks,
  practitioners: ctx.practitioners, services: ctx.services, visits: ctx.visits, districts: ctx.districts, now, date,
})

/** The vehicle `code` in scope (404 notFound). Field ('own'): only the vehicle they ride today (403 notYours). */
export function findVehicle(ctx, code, { s, branchIds, access: a, date }) {
  check(typeof code === 'string' && code.length > 0 && code.length < 12)
  const v = ctx.vehicles.find((x) => x.code === code)
  check(v && homeCareReadIds(s, branchIds).includes(v.branchId), 'notFound')
  if (a === 'own') {
    const me = ctx.practitioners.find((p) => p.userId && p.userId === s.user?.id)
    const day = dayOf(ctx.vehicleDays, v.code, date)
    const crew = day?.crew ?? v.defaultCrew ?? []
    check(me && crew.includes(me.id), 'notYours', 403)
  }
  return v
}

const patientName = (ctx, id) => {
  const p = ctx.patients.find((x) => x.id === id)
  return p ? { id: p.id, name: p.name, sex: p.sex } : null
}
const pracName = (ctx, id) => {
  const p = ctx.practitioners.find((x) => x.id === id)
  return p ? { id: p.id, name: p.name, sex: p.sex } : null
}

/** SMS + WhatsApp for an arrival-time change (only the ones the patient has; SMS always). */
export function etaChannels(patient) {
  const ok = patientChannels(patient)
  const list = ['sms', 'whatsapp'].filter((k) => k === 'sms' || ok.includes(k))
  return list
}
/** Tell each patient whose arrival time changed (Q4: only them). changes = etaChanges() rows. → [{ visitId, patient, from, to, channels }] */
export async function tellEtaChanges(changes, ctx, { now, by }) {
  const out = []
  for (const c of changes) {
    const v = ctx.visits.find((x) => x.id === c.visitId)
    const patient = ctx.patients.find((p) => p.id === v?.patientId) ?? { id: v?.patientId }
    const channels = await notifyPatient('visit-eta-changed', patient, { at: now, ref: c.visitId, channels: etaChannels(patient), from: c.from, to: c.to })
    await patchRow('visits', c.visitId, (x) => ({ ...x, activity: [...(x.activity ?? []), act('eta-changed', now, by, { from: c.from, to: c.to, channels })] }))
    out.push({ ...c, patient: patientName(ctx, v?.patientId), channels })
  }
  return out
}

/** ETAs of every vehicle route of `date` → Map visitId → eta row (for before / after comparisons). */
function allEtas(ctx, opts) {
  const C = coverageForDate(covCtx(ctx, opts))
  const m = new Map()
  for (const b of C.byVehicle.values()) for (const [id, e] of b.etas) m.set(id, e)
  return m
}

// ── Add / edit ──────────────────────────────────────────────────────────────────────────────────────────────────
/**
 * Validate the Add / Edit sheet body → the stored fields. Errors: invalidBody · plateInvalid (422) · plateTaken (409) ·
 * driverRequired (422, ambulance) · invalidMobile (422) · serviceNotHome (422) · kitUnknown (422) · crewUnknown (422) ·
 * dateInvalid (422). `self` = the code being edited (its own plate is not "taken").
 */
export function vehicleFields(body, ctx, { s, branchIds, self = null }) {
  check(body && VEHICLE_TYPES.includes(body.type))
  check(typeof body.branchId === 'string' && homeCareReadIds(s, branchIds).includes(body.branchId), 'forbidden', 403)
  const plate = { letters: normalizeLetters(body.plate?.letters), number: normalizePlateNumber(body.plate?.number) }
  if (!isPlate(plate)) throw new ActionError('plateInvalid', 422)
  if (ctx.vehicles.some((v) => v.code !== self && samePlate(v.plate, plate))) throw new ActionError('plateTaken', 409)
  check(VISITS_PER_DAY.includes(Number(body.visitsPerDay)))
  const home = ctx.services.filter((x) => x.visitType === 'home' && x.branchId === body.branchId && !x.deletedAt).map((x) => x.id)
  check(Array.isArray(body.serviceIds) && body.serviceIds.length > 0 && body.serviceIds.length <= 20)
  if (body.serviceIds.some((id) => !home.includes(id))) throw new ActionError('serviceNotHome', 422)
  const kitIds = ctx.kits.filter((k) => !k.pair).map((k) => k.id)
  check(Array.isArray(body.kitIds) && body.kitIds.length <= 20)
  if (body.kitIds.some((id) => !kitIds.includes(id))) throw new ActionError('kitUnknown', 422)
  check(Array.isArray(body.defaultCrew ?? []) && (body.defaultCrew ?? []).length <= 6)
  const crewOk = ctx.practitioners.filter((p) => p.branchId === body.branchId && p.type !== 'driver').map((p) => p.id)
  if ((body.defaultCrew ?? []).some((id) => !crewOk.includes(id))) throw new ActionError('crewUnknown', 422)
  const docs = {}
  for (const k of DOC_KEYS) {
    const d = body.docs?.[k] ?? null
    if (d != null && (!ISO_DATE.test(d) || Number.isNaN(Date.parse(`${d}T12:00:00Z`)))) throw new ActionError('dateInvalid', 422, { field: k })
    docs[k] = d
  }
  let driver = null
  if (body.type === 'ambulance') {
    const name = String(body.driver?.name ?? '').trim()
    const keep = self && !body.driver?.mobile ? ctx.vehicles.find((v) => v.code === self)?.driver : null
    if (!name || (!body.driver?.mobile && !keep)) throw new ActionError('driverRequired', 422)
    check(name.length <= 60)
    let masked = keep?.mobileMasked ?? null
    if (body.driver?.mobile) {
      const m = normalizeMobile(body.driver.mobile)
      if (!m) throw new ActionError('invalidMobile', 422)
      masked = maskMobile(m)
    }
    driver = { name: { ar: name, en: name }, initials: { ar: initialsOf(name), en: initialsOf(name) }, mobileMasked: masked }
  }
  const model = body.model && typeof body.model === 'object' ? { ar: String(body.model.ar ?? '').slice(0, 60), en: String(body.model.en ?? '').slice(0, 60) } : null
  return {
    type: body.type, plate, branchId: body.branchId, visitsPerDay: Number(body.visitsPerDay),
    serviceIds: [...new Set(body.serviceIds)], kitIds: [...new Set(body.kitIds)],
    defaultCrew: [...new Set(body.defaultCrew ?? [])], docs, driver, ...(model ? { model } : {}),
  }
}

/**
 * Raise `vehicle-doc-due` for each of the vehicle's documents due within DOC_DUE_DAYS (expired too), once per
 * (vehicle, document, date): a new date (renewed) raises again when it is due. Run after Add / Edit (the saved dates).
 */
export async function raiseDocsDue(vehicle, { now }) {
  const due = docsDue(vehicle, now.slice(0, 10))
  if (!due.length) return []
  const rows = await readCollection('notifications')
  const out = []
  for (const d of due) {
    if (rows.some((n) => n.kind === 'vehicle-doc-due' && n.ref === vehicle.code && n.data?.doc === d.key && n.data?.date === d.date)) continue
    out.push(await addNotification({ kind: 'vehicle-doc-due', ref: vehicle.code, branchId: vehicle.branchId, data: { vehicleCode: vehicle.code, doc: d.key, date: d.date, days: d.days } }, { now }))
  }
  return out
}

export async function addVehicle(body, { s, branchIds, now, user }) {
  const ctx = await readVehicleCtx()
  const f = vehicleFields(body, ctx, { s, branchIds })
  assertHomeCareOn(s, f.branchId) // M3: closing down → no new vehicles
  const row = { code: nextVehicleCode(ctx.vehicles), ...f, model: f.model ?? null, extras: [], outOfService: null, createdAt: now, createdBy: user.id }
  await updateCollection('vehicles', (xs) => [...xs, row])
  await raiseDocsDue(row, { now })
  return { vehicle: row, toast: 'vehicleAdded' }
}

export async function editVehicle(body, { s, branchIds, now, user, date }) {
  const ctx = await readVehicleCtx()
  const v = findVehicle(ctx, body?.code, { s, branchIds, access: 'full', date })
  const f = vehicleFields(body, ctx, { s, branchIds, self: v.code })
  if (f.branchId !== v.branchId) assertHomeCareOn(s, f.branchId)
  let next = null
  await updateCollection('vehicles', (xs) => xs.map((x) => (x.code === v.code ? (next = { ...x, ...f, model: f.model ?? x.model ?? null, updatedAt: now, updatedBy: user.id }) : x)))
  await raiseDocsDue(next, { now })
  return { vehicle: next, toast: 'vehicleSaved' }
}

// ── Kit check ───────────────────────────────────────────────────────────────────────────────────────────────────
/** Today's open visits on the vehicle whose service needs one of `missing` → [{ visitId, time, patient, kitId }]. */
function visitsNeeding(ctx, code, missing, date) {
  const svc = new Map(ctx.services.map((x) => [x.id, x]))
  return ctx.visits
    .filter((v) => v.vehicleCode === code && v.date === date && ['assigned', 'on-the-way'].includes(v.status))
    .map((v) => ({ v, kitId: (svc.get(v.serviceId)?.kitIds ?? []).find((k) => missing.includes(k)) }))
    .filter((x) => x.kitId)
    .sort((a, b) => a.v.time.localeCompare(b.v.time))
    .map(({ v, kitId }) => ({ visitId: v.id, time: v.time, patient: patientName(ctx, v.patientId), kitId }))
}

/**
 * kit-check { code, result: 'ok' | 'flag', items?: { [kitId]: 'ok' | 'missing' }, note?, check? }.
 * ok → every kit of the vehicle ok. flag → `items` must name at least one missing kit of the vehicle (422 nothingMissing).
 * check: true → { affected } (the flagged dialog's Warning), nothing written. Out of service → 409 wrongStatus.
 * Flag → one `vehicle-kit-missing` notification per affected visit. → { check, flagged[visitId], affected, toast }
 */
export async function kitCheck(body, { s, branchIds, now, user, access: a }) {
  const date = now.slice(0, 10)
  const ctx = await readVehicleCtx()
  const v = findVehicle(ctx, body?.code, { s, branchIds, access: a, date })
  check(!outOfServiceOn(v, date), 'wrongStatus')
  check(['ok', 'flag'].includes(body.result))
  const kits = v.kitIds ?? []
  let items
  if (body.result === 'ok') items = Object.fromEntries(kits.map((k) => [k, 'ok']))
  else {
    check(body.items && typeof body.items === 'object')
    items = Object.fromEntries(kits.map((k) => [k, body.items[k] === 'missing' ? 'missing' : 'ok']))
    if (!Object.values(items).includes('missing')) throw new ActionError('nothingMissing', 422)
  }
  const note = body.result === 'flag' && body.note ? String(body.note).trim().slice(0, 300) || null : null
  const missing = Object.entries(items).filter(([, x]) => x === 'missing').map(([k]) => k)
  const affected = visitsNeeding(ctx, v.code, missing, date)
  if (body.check) return { affected, missing }
  const me = ctx.practitioners.find((p) => p.userId && p.userId === user.id)
  const row = { vehicleCode: v.code, date, at: now, by: me?.id ?? user.id, items, note }
  await updateCollection('kitChecks', (xs) => [...xs, row])
  for (const x of affected) {
    await addNotification({ kind: 'vehicle-kit-missing', ref: x.visitId, branchId: v.branchId, data: { vehicleCode: v.code, kitId: x.kitId, visitTime: x.time } }, { now })
  }
  return { check: row, flagged: affected.map((x) => x.visitId), affected, missing, time: hhmmOf(now), toast: missing.length ? 'vehicleKitFlagged' : 'vehicleKitOk' }
}

// ── Change vehicle ──────────────────────────────────────────────────────────────────────────────────────────────
/** Candidate rows of the Change vehicle dialog → [{ code, type, ok, reason, coverage, crew[{ id, name, sex }], practitionerId, kitId }]. */
function candidatesView(visit, ctx, opts) {
  const c = covCtx(ctx, { ...opts, branchIds: [visit.branchId] })
  const svc = ctx.services.find((x) => x.id === visit.serviceId)
  return vehicleCandidates(visit, c).map((r) => {
    const veh = ctx.vehicles.find((x) => x.code === r.code)
    // The kit this row is about: the one it lacks, else the service's (pair → one name, D6).
    const kitId = r.coverage?.missing === 'kit' && r.coverage.what ? r.coverage.what : (svc?.kitIds ?? [])[0] ?? null
    const k = kitId ? ctx.kits.find((x) => x.id === kitShortId(kitId, svc?.kitIds ?? [])) ?? ctx.kits.find((x) => x.id === kitId) : null
    return {
      code: r.code, type: veh?.type ?? null, ok: r.ok, reason: r.reason, coverage: r.coverage,
      crew: r.crew.map((p) => ({ id: p.id, name: p.name, sex: p.sex, profession: p.profession ?? null })),
      practitionerId: r.ok ? crewFor(visit, r.crew) : null, kitId, kit: k ? { name: k.name, short: k.short ?? k.name } : null,
      outOfService: veh && outOfServiceOn(veh, visit.date) ? { until: veh.outOfService?.until ?? null } : null,
    }
  })
}

/**
 * change-vehicle { id, vehicleCode, check? } (flow vehicle-change). Assigned or on-the-way visits (409 wrongStatus).
 * check → { candidates, current: { code, practitioner }, eta: { before } }. Run: the target must be able to cover it
 * (409 cantCover { reason }); the visit moves (vehicleCode; practitioner = the crew member who can do it); the patient is
 * told only when her ETA changed (SMS + WhatsApp); a new practitioner gets it in the app (outbox, practitioner only).
 * → { visit, practitionerChanged, notified, etaBefore, etaAfter, toast: 'vehicleChanged' }
 */
export async function changeVehicle(body, { s, branchIds, now, user }) {
  const date = now.slice(0, 10)
  const ctx = await readVehicleCtx()
  check(typeof body?.id === 'string')
  const v = ctx.visits.find((x) => x.id === body.id)
  check(v && homeCareReadIds(s, branchIds).includes(v.branchId), 'notFound')
  check(['assigned', 'on-the-way'].includes(v.status), 'wrongStatus')
  const opts = { date: v.date, now }
  const candidates = candidatesView(v, ctx, opts)
  const before = allEtas(ctx, { ...opts, branchIds: [v.branchId] })
  if (body.check) {
    // etaBefore: the arrival time the patient has now (null = no vehicle → any time is news); the dialog's note compares to it.
    const b = before.get(v.id)
    const etaBefore = b?.etaMin != null && v.date === date ? fromMin(b.etaMin) : null
    return { candidates, current: { code: v.vehicleCode ?? null, practitioner: pracName(ctx, v.practitionerId) }, etaBefore }
  }
  check(typeof body.vehicleCode === 'string')
  const target = candidates.find((r) => r.code === body.vehicleCode)
  check(target, 'notFound')
  if (!target.ok) throw new ActionError('cantCover', 409, { reason: target.reason })
  const pid = target.practitionerId ?? v.practitionerId
  const moved = { ...v, vehicleCode: target.code, practitionerId: pid }
  const after = allEtas({ ...ctx, visits: ctx.visits.map((x) => (x.id === v.id ? moved : x)) }, { ...opts, branchIds: [v.branchId] })
  const etaBefore = before.get(v.id) ?? null
  const etaAfter = after.get(v.id) ?? null
  const row = await patchRow('visits', v.id, (x) => ({
    ...x, vehicleCode: target.code, practitionerId: pid,
    activity: [...(x.activity ?? []), act('vehicle-changed', now, user.id, { from: v.vehicleCode ?? null, to: target.code, practitionerFrom: v.practitionerId, practitionerTo: pid })],
  }))
  if (pid !== v.practitionerId) {
    await patchPlanSession(row, (sx) => ({ ...sx, practitionerId: pid, visitId: row.id }))
    await outbox([{ at: now, kind: 'visit-assigned-practitioner', ref: v.id, to: { practitionerId: pid }, channels: ['app'] }])
  }
  // Only this patient's time can change here (other stops on both routes keep theirs unless the move shifts them).
  const changes = etaChanges(before, after).filter((c) => date === v.date)
  // No vehicle before → no ETA before: the patient only knew the visit time, so the first ETA is news too.
  if (date === v.date && !etaBefore && etaAfter?.etaMin != null && !etaAfter.locked && !changes.some((c) => c.visitId === v.id)) {
    changes.push({ visitId: v.id, from: String(v.time).slice(0, 5), to: fromMin(etaAfter.etaMin) })
  }
  const told = await tellEtaChanges(changes, ctx, { now, by: user.id })
  const { code, ...safe } = row
  void code
  return {
    visit: safe, practitionerChanged: pid !== v.practitionerId, practitioner: pracName(ctx, pid), patient: patientName(ctx, v.patientId),
    notified: told.some((t) => t.visitId === v.id), told, etaBefore: etaBefore?.etaMin ?? null, etaAfter: etaAfter?.etaMin ?? null,
    vehicleCode: target.code, toast: 'vehicleChanged',
  }
}

// ── Reorder ─────────────────────────────────────────────────────────────────────────────────────────────────────
/**
 * reorder-route { code, order[visitId], check? } (flow vehicle-change). Today's route only. 409 lockedMoved (a done /
 * current stop moved, or the stops differ: invalidBody). check → { changes[{ visitId, from, to, patient }] } (the
 * dialog's «توصل {new} بدل {old}» and the Info names). Run: vehicleDays.routeOrder = order; SMS + WhatsApp only to the
 * changed patients. → { order, changes, told, toast: 'vehicleReordered' }
 */
export async function reorderRoute(body, { s, branchIds, now, user }) {
  const date = now.slice(0, 10)
  const ctx = await readVehicleCtx()
  const v = findVehicle(ctx, body?.code, { s, branchIds, access: 'full', date })
  check(Array.isArray(body.order) && body.order.length <= 40 && body.order.every((x) => typeof x === 'string'))
  const day = dayOf(ctx.vehicleDays, v.code, date)
  const crew = workingCrew(v, day, ctx.practitioners, date)
  const startGrid = ctx.practitioners.find((p) => p.id === (day?.location?.practitionerId ?? crew[0]?.id))?.location?.grid ?? null
  const route = routeOf(v, day, ctx.visits, date)
  const etas = routeEtas(route, { districts: ctx.districts, now, date, startGrid })
  const ids = route.map((x) => x.id)
  check(body.order.length === ids.length && body.order.every((id) => ids.includes(id)))
  if (!validReorder(route, etas, body.order)) throw new ActionError('lockedMoved', 409)
  const nextDay = { ...(day ?? { vehicleCode: v.code, date, crew: v.defaultCrew ?? [], startedAt: null, location: null }), routeOrder: body.order }
  const after = routeEtas(routeOf(v, nextDay, ctx.visits, date), { districts: ctx.districts, now, date, startGrid })
  const changes = etaChanges(etas, after).map((c) => ({ ...c, patient: patientName(ctx, ctx.visits.find((x) => x.id === c.visitId)?.patientId) }))
  if (body.check) return { changes }
  await updateCollection('vehicleDays', (xs) => (day ? xs.map((x) => (x.vehicleCode === v.code && x.date === date ? nextDay : x)) : [...xs, nextDay]))
  const told = await tellEtaChanges(changes, ctx, { now, by: user.id })
  return { order: body.order, changes, told, toast: 'vehicleReordered' }
}

// ── Out of service ──────────────────────────────────────────────────────────────────────────────────────────────
/**
 * out-of-service { code, until (ISO, today or later), reason (OOS_REASONS), todayVisits: 'move' | 'keep', check? }
 * (flow vehicle-add). check → { visits[{ visitId, time, patient }], moves[{ visitId, time, patient, to, eta, practitionerId }],
 * unplaced[visitId] } (today's assigned and on-the-way visits on it; the best covering vehicle each, in time order, as they go).
 * Run: vehicle.outOfService set; 'move' → moves applied (practitioner follows the crew), ETA changes told;
 * 'keep' (or nothing covers) → those visits lose their vehicle («بدون مركبة») and `vehicle-out-of-service` is raised.
 * 409 wrongStatus when already out of service. → { vehicle, moved, kept, told, toast: 'vehicleOutOfService' }
 */
export async function outOfService(body, { s, branchIds, now, user }) {
  const date = now.slice(0, 10)
  const ctx = await readVehicleCtx()
  const v = findVehicle(ctx, body?.code, { s, branchIds, access: 'full', date })
  check(!outOfServiceOn(v, date), 'wrongStatus')
  check(typeof body.until === 'string' && ISO_DATE.test(body.until) && body.until >= date, 'dateInvalid', 422)
  check(OOS_REASONS.includes(body.reason))
  check(['move', 'keep'].includes(body.todayVisits))
  const out = { ...v, outOfService: { until: body.until, reason: body.reason, todayVisits: body.todayVisits, by: user.id, at: now } }
  let work = { ...ctx, vehicles: ctx.vehicles.map((x) => (x.code === v.code ? out : x)) }
  const mine = ctx.visits.filter((x) => x.vehicleCode === v.code && x.date === date && ['assigned', 'on-the-way'].includes(x.status)).sort((a, b) => a.time.localeCompare(b.time))
  const visits = mine.map((x) => ({ visitId: x.id, time: x.time, patient: patientName(ctx, x.patientId) }))
  const moves = []
  const unplaced = []
  for (const x of mine) {
    const cur = work.visits.find((y) => y.id === x.id)
    const best = vehicleCandidates({ ...cur, vehicleCode: null }, covCtx(work, { date, now, branchIds: [v.branchId] })).find((r) => r.ok)
    if (!best) {
      unplaced.push(x.id)
      continue
    }
    const pid = crewFor(x, best.crew) ?? x.practitionerId
    moves.push({ visitId: x.id, time: x.time, patient: patientName(ctx, x.patientId), to: best.code, eta: best.coverage?.eta ?? null, practitionerId: pid })
    work = { ...work, visits: work.visits.map((y) => (y.id === x.id ? { ...y, vehicleCode: best.code, practitionerId: pid } : y)) }
  }
  if (body.check) return { visits, moves, unplaced }
  const before = allEtas(ctx, { date, now, branchIds: [v.branchId] })
  await updateCollection('vehicles', (xs) => xs.map((x) => (x.code === v.code ? out : x)))
  const apply = body.todayVisits === 'move' ? moves : []
  const kept = mine.filter((x) => !apply.some((m) => m.visitId === x.id)).map((x) => x.id)
  for (const m of apply) {
    const prev = mine.find((x) => x.id === m.visitId)
    const row = await patchRow('visits', m.visitId, (x) => ({
      ...x, vehicleCode: m.to, practitionerId: m.practitionerId,
      activity: [...(x.activity ?? []), act('vehicle-changed', now, user.id, { from: v.code, to: m.to, practitionerFrom: prev.practitionerId, practitionerTo: m.practitionerId, reason: 'out-of-service' })],
    }))
    if (m.practitionerId !== prev.practitionerId) {
      await patchPlanSession(row, (sx) => ({ ...sx, practitionerId: m.practitionerId, visitId: row.id }))
      await outbox([{ at: now, kind: 'visit-assigned-practitioner', ref: m.visitId, to: { practitionerId: m.practitionerId }, channels: ['app'] }])
    }
  }
  for (const id of kept) {
    await patchRow('visits', id, (x) => ({ ...x, vehicleCode: null, activity: [...(x.activity ?? []), act('vehicle-removed', now, user.id, { from: v.code, reason: 'out-of-service' })] }))
  }
  const fresh = { ...ctx, vehicles: ctx.vehicles.map((x) => (x.code === v.code ? out : x)), visits: await readCollection('visits') }
  const after = allEtas(fresh, { date, now, branchIds: [v.branchId] })
  const told = await tellEtaChanges(etaChanges(before, after), fresh, { now, by: user.id })
  if (kept.length) {
    await addNotification({ kind: 'vehicle-out-of-service', ref: v.code, branchId: v.branchId, data: { vehicleCode: v.code, until: body.until, visitIds: kept } }, { now })
  }
  const toCodes = [...new Set(apply.map((m) => m.to))]
  return { vehicle: out, moved: apply, kept, told, to: toCodes.length === 1 ? toCodes[0] : null, toast: 'vehicleOutOfService' }
}

/** back-in-service { code } (flow vehicle-add) → { vehicle }. 409 wrongStatus when it isn't out of service. */
export async function backInService(body, { s, branchIds, now, user }) {
  const date = now.slice(0, 10)
  const ctx = await readVehicleCtx()
  const v = findVehicle(ctx, body?.code, { s, branchIds, access: 'full', date })
  check(Boolean(v.outOfService), 'wrongStatus')
  let next = null
  await updateCollection('vehicles', (xs) => xs.map((x) => (x.code === v.code ? (next = { ...x, outOfService: null, updatedAt: now, updatedBy: user.id }) : x)))
  return { vehicle: next, toast: 'vehicleBackInService' }
}

// ── Assign: the visit's vehicle ─────────────────────────────────────────────────────────────────────────────────
/**
 * The vehicle a visit gets when it's assigned to `prac` (Assign / Auto-assign, §7.7). `wanted` = the Assign dialog's
 * Select (code) or undefined → the practitioner's vehicle today. A vehicle that doesn't carry the service's kit (or has
 * it flagged today) → 409 vehicleMissingKit for an explicit pick; for the default it's skipped (null = «بدون مركبة»).
 */
export function vehicleForAssign(visit, prac, ctx, { now, wanted }) {
  const date = visit.date
  const svc = ctx.services.find((x) => x.id === visit.serviceId)
  const hasKit = (veh) => {
    if (!veh || outOfServiceOn(veh, date) || !(veh.serviceIds ?? []).includes(visit.serviceId)) return false
    const ok = kitsOnBoard(veh, ctx.kitChecks, date)
    return (svc?.kitIds ?? []).every((k) => (veh.kitIds ?? []).includes(k) && (date !== now.slice(0, 10) || ok.has(k)))
  }
  // The practitioner rides it that day (its working crew) — else they'd be on a vehicle they aren't on.
  const rides = (veh) => workingCrew(veh, dayOf(ctx.vehicleDays, veh.code, date), ctx.practitioners, date).some((p) => p.id === prac.id)
  const carries = (veh) => hasKit(veh) && rides(veh)
  if (wanted) {
    const veh = ctx.vehicles.find((x) => x.code === wanted && x.branchId === visit.branchId)
    check(veh, 'notFound')
    if (!hasKit(veh)) throw new ActionError('vehicleMissingKit', 409, { vehicleCode: wanted })
    if (!rides(veh)) throw new ActionError('cantCover', 409, { reason: 'crew', vehicleCode: wanted })
    return veh.code
  }
  const own = vehicleOfPractitioner(prac.id, { vehicles: ctx.vehicles.filter((x) => x.branchId === visit.branchId), days: ctx.vehicleDays, date })
  return carries(own) ? own.code : null
}

/** Assign dialog preview: the coverage each vehicle would give the visit with `practitionerId` → [{ code, type, ok, reason, coverage, crew }]. */
export function assignPreview(visit, practitionerId, ctx, { now }) {
  const v = { ...visit, status: 'assigned', practitionerId: practitionerId ?? null, vehicleCode: null }
  // Only a vehicle the picked practitioner rides that day can take the visit with them (else: reason 'crew').
  return candidatesView(v, ctx, { date: v.date, now }).map((r) =>
    r.ok && practitionerId && !r.crew.some((p) => p.id === practitionerId) ? { ...r, ok: false, reason: 'crew', practitionerId: null } : r,
  )
}
