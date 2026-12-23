import 'server-only'
import { randomInt } from 'node:crypto'
import { connection } from 'next/server'
import { action, readJson, ok, ActionError } from './http'
import { readCollection, updateCollection, withStoreLock } from './store'
import { getSession } from './session'
import { nowFor } from './clock'
import { scopeIds } from './bookings'
import { access } from '@/lib/domain/roles'
import { planTotals } from '@/lib/domain/bookings'
import { isDemo } from '@/lib/demo'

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
 * noChannel 422 · codeExpired 410 · slotUnavailable 422 (not on the working-hours grid) · tooManyAttempts 429
 * (5 wrong check-in / patient codes in 10 min → locked 10 min, per user).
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

/** Throw unless `cond`; `extra` fields ride along in the error body. */
export function check(cond, code = 'invalidBody', status, extra) {
  if (!cond) throw new ActionError(code, status ?? STATUS[code] ?? 400, extra)
}
export const STATUS = {
  invalidBody: 400, forbidden: 403, notFound: 404, wrongStatus: 409, requestExpired: 409, slotTaken: 409, tooEarly: 409, notToday: 409,
  wrongCode: 422, slotPast: 422, closedDay: 422, outOfRange: 422, planEmpty: 422, amountMismatch: 422, noChannel: 422, codeExpired: 410,
  slotUnavailable: 422, tooManyAttempts: 429,
  // Wave 3 (schedule + services actions)
  conflict: 409, overlap: 409, coverBusy: 409, notPending: 409, noChange: 422, reasonRequired: 422, invalidTime: 422, devOnly: 403,
  // Wave 3 review (server fixes)
  pastDate: 422, channelOff: 422, serviceClinicMismatch: 422,
  // Wave 4 (home care actions)
  unavailable: 409, pendingApproval: 409, codeRequired: 409, nothingToAssign: 409, duplicateLicence: 409, moduleOff: 409,
  appOnly: 422, invalidCode: 422, doneLocked: 422, invalidLicence: 422, invalidMobile: 422, licenceLocked: 422,
  // Wave 5 (finance + reviews actions)
  weekOpen: 409, fullyRefunded: 409, paymentFailed: 409, notDisputed: 409, alreadyReplied: 409, hidden: 409, noReply: 409,
  alreadyReported: 409, notUnderReview: 409, notOwn: 403,
  detailsRequired: 422, nothingSelected: 422, amountRange: 422, messageRequired: 422, noteRequired: 422, textRequired: 422,
  tooLong: 422, personalData: 422,
  // Wave 5 review (server fixes)
  nothingLeft: 409,
  // v1.3 Cancel with options
  tooLate: 409, offerClosed: 409, destinationRequired: 422,
  // Wave 6 (settings + notifications + help actions)
  orgOnly: 403, branchNotYours: 403, notYours: 403,
  duplicate: 409, emailTaken: 409, lastAdmin: 409, self: 409, notInvited: 409, inviteExpired: 409, alreadyPaused: 409, notPaused: 409,
  methodLocked: 409, locked: 409, pendingExists: 409, noPending: 409, alreadyEnded: 409, alreadyVoted: 409,
  otpExpired: 410, tooManyTries: 429, resendTooSoon: 429,
  nameRequired: 422, nameEnRequired: 422, cityRequired: 422, phoneInvalid: 422, licenceInvalid: 422, crInvalid: 422, vatInvalid: 422,
  unifiedInvalid: 422, emailInvalid: 422, websiteInvalid: 422, aboutTooLong: 422, specialtyRequired: 422, mobileInvalid: 422, roleRequired: 422,
  branchRequired: 422, lastChannel: 422, lastMethod: 422, sameTime: 422, timeInvalid: 422, ibanInvalid: 422, notSaudi: 422, sameAccount: 422,
  holderRequired: 422, letterRequired: 422, letterType: 422, letterTooBig: 422, otpWrong: 422, notOnNabdi: 422, noLiveService: 422,
  fileTooBig: 422, fileType: 422, topicRequired: 422, tooShort: 422, imageType: 422, imageTooBig: 422,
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
  return isDemo() && checkInCode ? { ...rest, demoCode: checkInCode } : rest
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

// ── Code attempts (review S2) ──────────────────────────────────────────────────────────────────────────────────────
/**
 * Wrong 6-digit codes (check-in booking codes, case-open patient codes) are throttled per user and per kind:
 * ATTEMPT_LIMIT wrong codes within ATTEMPT_WINDOW_MS lock that user out of that kind for ATTEMPT_LOCK_MS
 * (429 tooManyAttempts, also on the attempt that hits the limit). Kept in the store (collection 'attempts', not served
 * by /api/<collection>; cleared by the dev reset) so every module instance and process sees the same counter.
 * Real wall-clock time, never the fixed demo clock (it would never unlock). A right code clears the counter.
 * Call these inside the action handler (under withStoreLock).
 */
export const ATTEMPT_LIMIT = 5
export const ATTEMPT_WINDOW_MS = 10 * 60 * 1000
export const ATTEMPT_LOCK_MS = 10 * 60 * 1000
const attemptKey = (kind, userId) => `${kind}:${userId ?? 'anon'}`

/** Throw 429 tooManyAttempts while the user is locked out of `kind`. */
export async function assertNotLocked(kind, userId, at = Date.now()) {
  const rows = await readCollection('attempts')
  const row = rows.find((r) => r.id === attemptKey(kind, userId))
  if (row?.lockedUntil && row.lockedUntil > at) throw new ActionError('tooManyAttempts', 429)
}

/** Record one wrong code; returns true when this attempt reached the limit (the caller answers 429). */
export async function recordWrongCode(kind, userId, at = Date.now()) {
  const id = attemptKey(kind, userId)
  let locked = false
  await updateCollection('attempts', (rows) => {
    const prev = rows.find((r) => r.id === id) ?? { id, fails: [], lockedUntil: null }
    const fails = [...prev.fails.filter((t) => at - t < ATTEMPT_WINDOW_MS), at]
    locked = fails.length >= ATTEMPT_LIMIT
    const next = locked ? { id, fails: [], lockedUntil: at + ATTEMPT_LOCK_MS } : { id, fails, lockedUntil: prev.lockedUntil ?? null }
    return [...rows.filter((r) => r.id !== id), next]
  })
  return locked
}

/** Forget the user's wrong codes of `kind` (after a right code). */
export async function clearWrongCodes(kind, userId) {
  const id = attemptKey(kind, userId)
  const rows = await readCollection('attempts')
  if (rows.some((r) => r.id === id)) await updateCollection('attempts', (all) => all.filter((r) => r.id !== id))
}

/**
 * check() for a submitted code: on `ok` clears the counter; otherwise records the wrong code and throws 422
 * wrongCode (429 tooManyAttempts when this one reached the limit).
 */
export async function checkCode(ok, kind, userId) {
  if (ok) return clearWrongCodes(kind, userId)
  const locked = await recordWrongCode(kind, userId)
  throw locked ? new ActionError('tooManyAttempts', 429) : new ActionError('wrongCode', 422)
}

// ── Plan money + payment codes (review B2, nit 2) ─────────────────────────────────────────────────────────────────
/**
 * Totals for an action response with the booking's real channel and payment (the UI used to get the nabdi/online
 * default): planTotals(lines, { channel: booking.channel, payment: booking.payment }). Plus `online` / `clinic`, the
 * same pair caseById returns.
 */
export function caseTotals(lines, booking, rates) {
  const channel = booking?.channel ?? 'nabdi'
  return {
    ...planTotals(lines, { channel, payment: booking?.payment === 'clinic' ? 'clinic' : 'online', rates }),
    online: planTotals(lines, { channel, payment: 'online', rates }),
    clinic: planTotals(lines, { channel, payment: 'clinic', rates }),
  }
}

/**
 * Void the case's pending payment code (status 'void', code null, voidedAt) and unlink it from the case
 * (case.paymentId → null), so the Pay page issues a NEW code (pay-code-new, new NB-P number) at the current plan
 * total. Call when the plan's lines / total change or the plan goes back to draft. Returns the voided row or null.
 * Does not touch the case row: the caller writes `paymentId: null` in its own patchRow.
 */
export async function voidPendingPayment(c, now) {
  if (!c.paymentId) return null
  const payments = await readCollection('payments')
  const p = payments.find((x) => x.id === c.paymentId)
  if (!p || p.status !== 'pending') return null
  return patchRow('payments', p.id, (x) => ({ ...x, status: 'void', code: null, voidedAt: now }))
}
