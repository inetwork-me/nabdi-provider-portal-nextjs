import 'server-only'
import { randomInt } from 'node:crypto'
import { connection } from 'next/server'
import { action, readJson, ok, ActionError } from './http'
import { readCollection, updateCollection, withStoreLock } from './store'
import { getSession } from './session'
import { nowFor } from './clock'
import { scopeIds } from './bookings'
import { access } from '@/lib/domain/roles'

/**
 * Shared plumbing of POST /api/actions/bookings/<name> (Wave 2). One route file per action calls
 * bookingRoute(flow, handler):
 *   - readJson (CSRF guard + JSON body) → getSession() → role check on the roles.js flow
 *     (need 'full' by default; 'any' lets a partial right through, e.g. receptionist `open-case-only`)
 *   - handler({ body, s, now, branchIds, user, access }) runs inside withStoreLock (re-read, check, write as one unit)
 *   - returns ok({ ...handler result }) → { ok: true, … }; ActionError → { ok: false, error: '<key>' } with its status.
 * Error keys (messages bookings.errors.<key>, else common.errors.<key>): invalidBody 400 · forbidden 403 ·
 * notFound 404 · wrongStatus 409 · requestExpired 409 · slotTaken 409 · tooEarly 409 · notToday 409 ·
 * wrongCode 422 · slotPast 422 · closedDay 422 · outOfRange 422 · planEmpty 422 · amountMismatch 422 ·
 * noChannel 422 · codeExpired 410.
 */
export function bookingRoute(flow, handler, { need = 'full' } = {}) {
  return action(async (request) => {
    await connection()
    const [body, bad] = await readJson(request)
    if (bad) return bad
    const s = await getSession()
    const a = access(s.role, flow)
    if (need === 'full' ? a !== 'full' : a === 'none') throw new ActionError('forbidden', 403)
    const now = nowFor(s.settings)
    const branchIds = scopeIds(s)
    const result = await withStoreLock(() => handler({ body, s, now, branchIds, user: s.user, access: a }))
    return ok(result ?? {})
  })
}

/** Throw unless `cond`. */
export function check(cond, code = 'invalidBody', status) {
  if (!cond) throw new ActionError(code, status ?? STATUS[code] ?? 400)
}
const STATUS = {
  invalidBody: 400, forbidden: 403, notFound: 404, wrongStatus: 409, requestExpired: 409, slotTaken: 409, tooEarly: 409, notToday: 409,
  wrongCode: 422, slotPast: 422, closedDay: 422, outOfRange: 422, planEmpty: 422, amountMismatch: 422, noChannel: 422, codeExpired: 410,
}

/** The row `id` of `collection`, in the session's branches; throws notFound (also for another branch's row). */
export async function findScoped(collection, id, branchIds) {
  check(typeof id === 'string' && id.length > 0 && id.length < 40, 'invalidBody')
  const rows = await readCollection(collection)
  const row = rows.find((r) => r.id === id)
  check(row && branchIds.includes(row.branchId), 'notFound')
  return row
}

/** Replace row `id` with fn(row) and return the new row (call inside the handler, i.e. under the store lock). */
export async function patchRow(collection, id, fn) {
  let next = null
  await updateCollection(collection, (rows) =>
    rows.map((r) => {
      if (r.id !== id) return r
      next = fn(r)
      return next
    }),
  )
  return next
}

/** Append a row and return it. */
export async function insertRow(collection, row) {
  await updateCollection(collection, (rows) => [...rows, row])
  return row
}

/** ISO datetime with an offset, e.g. '2026-12-14T16:30:00+03:00'. */
export const isIsoDateTime = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(v) && !Number.isNaN(Date.parse(v))
export const isCode6 = (v) => typeof v === 'string' && /^\d{6}$/.test(v)
export const shortText = (v, max = 500) => v == null || (typeof v === 'string' && v.length <= max)

/** A fresh 6-digit check-in code not used by any booking / request. */
export function newCode(rows = []) {
  const used = new Set(rows.map((r) => r.checkInCode).filter(Boolean))
  let c
  do c = String(randomInt(100000, 1000000))
  while (used.has(c))
  return c
}

/** Rows returned to the browser: no check-in code (outside production it rides along as `demoCode`). */
export const clientRow = (row) => {
  if (!row) return row
  const { checkInCode, ...rest } = row
  return process.env.NODE_ENV !== 'production' && checkInCode ? { ...rest, demoCode: checkInCode } : rest
}

/** A complete booking row (map §9.3) from the given fields; every optional field defaults to null. */
export function bookingRow(o) {
  return {
    id: o.id, branchId: o.branchId, requestId: o.requestId ?? null,
    patientId: o.patientId, doctorId: o.doctorId, clinicId: o.clinicId, serviceId: o.serviceId,
    service: o.service, durationMin: o.durationMin, startsAt: o.startsAt, priceHalalas: o.priceHalalas,
    channel: o.channel, payment: o.payment, status: o.status ?? 'confirmed', unscheduled: Boolean(o.unscheduled),
    checkInCode: o.checkInCode, checkedInAt: null, sessionStartedAt: null, finishedAt: null, room: null,
    noShowAt: null, disputeUntil: null, cancelledAt: null, rescheduledFrom: null,
    note: { patient: o.note?.patient ?? null, doctor: o.note?.doctor ?? null }, caseId: null,
    createdAt: o.createdAt, requestedAt: o.requestedAt ?? null, activity: o.activity ?? [],
  }
}
