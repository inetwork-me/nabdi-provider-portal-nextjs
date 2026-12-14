import 'server-only'
import { readCollection } from './store'
import { ActionError } from './http'
import { check, findScoped, patchRow, isCode6, assertNotLocked, recordWrongCode, clearWrongCodes } from './booking-actions'
import { outbox } from './schedule-actions'
import { addWorkingDays } from '@/lib/domain/availability'
import { addDays } from '@/lib/dates'
import {
  DAILY_LIMITS, FREQUENCIES, MOBILE_RE, PLAN_TYPE_BY_ID, PRAC_SERVICES, PROFESSIONS, SCFHS_RE, SESSIONS_RANGE,
  eligibility, etaMinutes, fromMin, hhmmOf, initialsOf, kmBetween, maskMobile, minutesFrom, moneyClosed,
  moneyDue, moneyHeld, normalizeMobile, onLeave, refundFor, sessionDates, toMin,
} from '@/lib/domain/homecare'

/**
 * Shared plumbing of POST /api/actions/home-care/<name> (Wave 4). Call inside an actionRoute handler (store lock held).
 * Patient messages are mocked in `outbox` (patient id + channels only, never contacts). Every visit change appends an
 * `activity` row. Returned rows go through clientVisit (no confirmation code).
 */

/** A visit row for the browser: the 6-digit confirmation `code` is a secret and never leaves the server. */
export const clientVisit = (v) => {
  if (!v) return v
  const { code, ...rest } = v
  void code
  return rest
}
/** A practitioner row for the browser (no raw mobile). */
export const clientPrac = (p) => {
  if (!p) return p
  const { mobile, ...rest } = p
  void mobile
  return rest
}

/** Everything a home-care rule needs, read once under the lock. */
export async function readCtx() {
  const [visits, practitioners, districts, patients, plans] = await Promise.all(['visits', 'practitioners', 'districts', 'patients', 'carePlans'].map((c) => readCollection(c)))
  return { visits, practitioners, districts, patients, plans }
}

/** Branch ids in scope where the home-care module is on (a branch with it off refuses the action: 403). */
export const homeCareBranchIds = (s, branchIds) => branchIds.filter((id) => !(s.branches.find((b) => b.id === id)?.modulesOff ?? []).includes('home-care'))

/** The visit `id` in scope (404 otherwise). Field users ('own'): only their own visits (404 for others, no leak). */
export async function findVisit(id, { s, branchIds, access: a }) {
  const v = await findScoped('visits', id, homeCareBranchIds(s, branchIds))
  if (a === 'own') {
    const pracs = await readCollection('practitioners')
    const me = pracs.find((p) => p.userId && p.userId === s.user?.id)
    check(me && v.practitionerId === me.id, 'notFound')
  }
  return v
}
export async function findPlan(id, { s, branchIds }) {
  return findScoped('carePlans', id, homeCareBranchIds(s, branchIds))
}
export async function findPrac(id, { s, branchIds }) {
  return findScoped('practitioners', id, homeCareBranchIds(s, branchIds))
}

/** Activity row helper. */
export const act = (type, at, by, extra = {}) => ({ at, type, by, ...extra })

const SEND_KEYS = ['sms', 'whatsapp', 'email', 'app']
/** The patient's available profile channels (never print). */
export const profileChannels = (patient) => SEND_KEYS.filter((k) => patient?.channels?.[k])
/**
 * Validate a channel pick against the patient's profile (brief §6f): at least one (422 noChannel), each available
 * (422 noChannel { channel }), never app-only (422 appOnly). No `print` here (tracking link / approval request).
 * `wanted` null → every available channel (row menu «أرسل رابط التتبع»).
 */
export function pickChannels(wanted, patient) {
  const available = profileChannels(patient)
  const list = wanted == null ? available : wanted
  check(Array.isArray(list) && list.length > 0 && list.every((k) => typeof k === 'string'), 'noChannel')
  const uniq = [...new Set(list)]
  const bad = uniq.find((k) => !available.includes(k))
  if (bad) throw new ActionError('noChannel', 422, { channel: bad })
  check(uniq.some((k) => k !== 'app'), 'appOnly')
  return SEND_KEYS.filter((k) => uniq.includes(k))
}

/** Tell the patient on their profile channels (mock outbox). → the channels used. */
export async function notifyPatient(kind, patientId, channels, { at, ref, ...extra }) {
  await outbox([{ at, kind, ref, to: { patientId }, channels, ...extra }])
  return channels
}

/** Eligibility of one practitioner for a visit, or 409 unavailable { reason }. */
export function assertEligible(prac, visit, ctx) {
  check(prac, 'notFound')
  const e = eligibility(prac, visit, ctx)
  if (!e.ok) throw new ActionError('unavailable', 409, { reason: e.reason, practitionerId: prac.id })
  return e
}

/** Assign `visit` to `prac` (manual or auto): status, activity, money held, outbox. → the new row. */
export async function assignVisit(visit, prac, { now, by, auto = false, patients }) {
  const patient = patients.find((p) => p.id === visit.patientId)
  const row = await patchRow('visits', visit.id, (v) => ({
    ...v, status: 'assigned', practitionerId: prac.id, suggest: v.suggest, field: null, money: moneyHeld(v),
    activity: [...(v.activity ?? []), act('assigned', now, by, { auto, practitionerId: prac.id })],
  }))
  const channels = profileChannels(patient)
  await notifyPatient('visit-assigned', visit.patientId, channels, { at: now, ref: visit.id, practitionerId: prac.id })
  return { visit: row, channels }
}

/** Substitute's arrival estimate: its km to the patient's district at SPEED_KMH from `now` → { km, etaMin, etaAt (HH:MM) }. */
export function substituteEta(prac, visit, districts, now) {
  const d = districts.find((x) => x.id === visit.districtId)
  const km = kmBetween(prac.location?.grid, d?.grid)
  const etaMin = etaMinutes(km)
  const base = Math.max(toMin(hhmmOf(now)), toMin(visit.time) - (etaMin ?? 0))
  return { km, etaMin, etaAt: etaMin == null ? null : fromMin(base + etaMin) }
}

/** Mark the plan session linked to a visit (cancelled / done …). */
export async function patchPlanSession(visit, fn) {
  if (!visit.planId) return null
  return patchRow('carePlans', visit.planId, (p) => {
    const sessions = (p.sessions ?? []).map((x) => (x.visitId === visit.id || (x.no === visit.sessionNo && !x.visitId) ? fn(x) : x))
    const live = sessions.filter((x) => x.status !== 'cancelled')
    const allDone = live.length > 0 && live.every((x) => x.status === 'done')
    return { ...p, sessions, ...(allDone && p.status !== 'done' ? { status: 'done', finishedAt: visit.doneAt ?? p.finishedAt ?? null } : {}) }
  })
}

// ── Field events (dev-only practitioner-app simulator, D9) ─────────────────────────────────────────────────────
/**
 * One practitioner-app event on a visit → the new row. Rules (map §7.6, lead D9):
 *   left      assigned → on-the-way (leftAt = now; ETA from the district grid; lateMin 0)
 *   late      on-the-way / assigned: field.lateMin = body.lateMin (1–240) — the app's lateness feed
 *   arrived   on-the-way → in-session (arrivedAt, check-in by location; lateness ends)
 *   confirm   in-session: the patient's 6-digit code (422 invalidCode; 5 wrong in 10 min → 429) → confirmedAt
 *   done      in-session + confirmed (409 codeRequired) → done; money DUE in the confirmation's settlement week;
 *             the linked plan session is done (plan done when it was the last one)
 *   not-home  on-the-way / in-session (not confirmed) → not-home; prepaid → full refund; practitioner time logged
 */
export async function fieldEvent(v, body, { now, by, userId, districts, practitioners }) {
  const e = body.event
  const f = v.field ?? {}
  const prac = practitioners.find((p) => p.id === v.practitionerId)
  if (e === 'left') {
    check(v.status === 'assigned', 'wrongStatus')
    const d = districts.find((x) => x.id === v.districtId)
    const km = kmBetween(prac?.location?.grid, d?.grid)
    const etaMin = etaMinutes(km)
    const etaAt = etaMin == null ? null : `${now.slice(0, 10)}T${fromMin(toMin(hhmmOf(now)) + etaMin)}:00+03:00`
    return patchRow('visits', v.id, (x) => ({
      ...x, status: 'on-the-way', field: { leftAt: now, etaAt, etaMin, km, lateMin: 0, pin: prac?.location?.pin ?? null, at: now, arrivedAt: null, checkInBy: null },
      activity: [...(x.activity ?? []), act('left', now, by)],
    }))
  }
  if (e === 'late') {
    check(['assigned', 'on-the-way'].includes(v.status), 'wrongStatus')
    check(Number.isInteger(body.lateMin) && body.lateMin >= 0 && body.lateMin <= 240)
    return patchRow('visits', v.id, (x) => ({ ...x, field: { ...(x.field ?? {}), lateMin: body.lateMin, at: now } }))
  }
  if (e === 'arrived') {
    check(v.status === 'on-the-way', 'wrongStatus')
    return patchRow('visits', v.id, (x) => ({
      ...x, status: 'in-session', field: { ...f, arrivedAt: now, checkInBy: 'location', lateMin: 0, at: now },
      activity: [...(x.activity ?? []), act('arrived', now, by, { checkInBy: 'location' })],
    }))
  }
  if (e === 'confirm') {
    check(v.status === 'in-session', 'wrongStatus')
    check(!v.confirmedAt, 'wrongStatus')
    check(isCode6(body.code), 'invalidCode')
    await assertNotLocked('visit-code', userId)
    if (body.code !== v.code) {
      const locked = await recordWrongCode('visit-code', userId)
      throw locked ? new ActionError('tooManyAttempts', 429) : new ActionError('invalidCode', 422)
    }
    await clearWrongCodes('visit-code', userId)
    const row = await patchRow('visits', v.id, (x) => ({ ...x, confirmedAt: now, activity: [...(x.activity ?? []), act('confirmed', now, by)] }))
    await patchPlanSession(row, (sx) => ({ ...sx, confirmedAt: now }))
    return row
  }
  if (e === 'done') {
    check(v.status === 'in-session', 'wrongStatus')
    check(v.confirmedAt, 'codeRequired')
    const row = await patchRow('visits', v.id, (x) => ({
      ...x, status: 'done', doneAt: now, money: moneyDue(x, x.confirmedAt), field: { ...(x.field ?? {}), at: now },
      activity: [...(x.activity ?? []), act('done', now, by)],
    }))
    await patchPlanSession(row, (sx) => ({ ...sx, status: 'done', confirmedAt: row.confirmedAt, visitId: row.id }))
    return row
  }
  if (e === 'not-home') {
    check(['on-the-way', 'in-session'].includes(v.status) && !v.confirmedAt, 'wrongStatus')
    const timeLoggedMin = f.leftAt ? Math.max(0, minutesFrom(f.leftAt, now)) : 0
    const row = await patchRow('visits', v.id, (x) => ({
      ...x, status: 'not-home', field: { ...(x.field ?? {}), notHomeAt: now, timeLoggedMin, at: now },
      refund: refundFor(x, 'patient-not-home', now), money: moneyClosed(x),
      activity: [...(x.activity ?? []), act('not-home', now, by, { timeLoggedMin })],
    }))
    await patchPlanSession(row, (sx) => ({ ...sx, status: 'missed' }))
    return row
  }
  throw new ActionError('invalidBody', 400)
}

// ── Practitioner form ────────────────────────────────────────────────────────────────────────────────────────
const isName = (v) => v && typeof v === 'object' && ['ar', 'en'].every((k) => typeof v[k] === 'string' && v[k].trim().length >= 2 && v[k].length <= 80)
/**
 * Validate the Add / Edit practitioner body → clean fields. One-language names are accepted as a string and copied to
 * both languages. 422 invalidLicence (SCFHS NN-XX-NNNNN) · 422 invalidMobile · 400 invalidBody · 403 forbidden (branch).
 */
export function pracFields(body, { s, branchIds, districts }) {
  const name = typeof body.name === 'string' ? { ar: body.name.trim(), en: body.name.trim() } : body.name
  check(isName(name))
  check(['m', 'f'].includes(body.sex) && PROFESSIONS.includes(body.profession))
  const scfhs = String(body.scfhs ?? '').trim().toUpperCase()
  check(SCFHS_RE.test(scfhs), 'invalidLicence')
  const mobile = normalizeMobile(body.mobile)
  check(mobile && MOBILE_RE.test(mobile), 'invalidMobile')
  const branchId = body.branchId ?? s.branch?.id
  check(homeCareBranchIds(s, branchIds).includes(branchId), 'forbidden', 403)
  check(DAILY_LIMITS.includes(body.dailyLimit))
  check(Array.isArray(body.areas) && body.areas.length > 0 && body.areas.every((a) => districts.some((d) => d.id === a)))
  check(Array.isArray(body.serviceIds) && body.serviceIds.length > 0 && body.serviceIds.every((x) => PRAC_SERVICES.includes(x)))
  return {
    name: { ar: name.ar.trim(), en: name.en.trim() }, initials: { ar: initialsOf(name.ar), en: initialsOf(name.en) }, sex: body.sex,
    profession: body.profession, scfhs, mobile, mobileMasked: maskMobile(mobile), branchId, dailyLimit: body.dailyLimit,
    areas: [...new Set(body.areas)], serviceIds: PRAC_SERVICES.filter((x) => body.serviceIds.includes(x)),
  }
}
/** Licence of a new practitioner: pending, checked within 1 working day (lead rule). */
export const pendingLicence = (now) => ({ status: 'pending', sentAt: now, dueBy: addWorkingDays(now.slice(0, 10), 1), verifiedAt: null })

// ── Plan form ────────────────────────────────────────────────────────────────────────────────────────────────
export const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && addDays(v, 0) === v
export const isTime30 = (v) => typeof v === 'string' && /^([01]\d|2[0-3]):(00|30)$/.test(v)
export const isPlanPrice = (v) => Number.isInteger(v) && v >= 100 && v <= 5000000
/** Goals: strings (« · » separated in the form) or { ar, en } → [{ id, name, now: null, ratio: 0, reached: false }]; existing ids kept by name. */
export function goalsOf(list, prev = []) {
  check(Array.isArray(list) && list.length <= 10)
  return list.map((g, i) => {
    const name = typeof g === 'string' ? g.trim() : g?.ar || g?.en ? { ar: String(g.ar ?? g.en).trim(), en: String(g.en ?? g.ar).trim() } : null
    check(name && (typeof name === 'string' ? name.length >= 2 && name.length <= 120 : name.ar.length >= 2))
    const key = typeof name === 'string' ? name : name.ar
    const old = prev.find((x) => (typeof x.name === 'string' ? x.name : x.name?.ar) === key)
    return old ?? { id: `g${i + 1}`, name, now: null, ratio: 0, reached: false }
  })
}
/**
 * Validate New / Edit plan fields → { type, serviceId, sessionsTotal, frequency, practitioner, startDate, time, priceHalalas }.
 * The practitioner must be able to deliver the plan's service (409 unavailable { reason }).
 */
export function planFields(body, { practitioners, today, edit = null }) {
  const type = PLAN_TYPE_BY_ID[body.type ?? edit?.type]
  check(type)
  const sessionsTotal = body.sessionsTotal
  check(Number.isInteger(sessionsTotal) && sessionsTotal >= SESSIONS_RANGE.min && sessionsTotal <= SESSIONS_RANGE.max)
  check(FREQUENCIES.includes(body.frequency))
  check(isDate(body.startDate))
  if (!edit || body.startDate !== edit.startDate) check(body.startDate >= today, 'pastDate')
  const time = body.time ?? edit?.time ?? '09:30'
  check(isTime30(time))
  check(isPlanPrice(body.priceHalalas))
  const prac = practitioners.find((p) => p.id === body.practitionerId)
  check(prac, 'notFound')
  let reason = null
  if (prac.licence?.status !== 'verified') reason = 'licence'
  else if (prac.paused) reason = 'paused'
  else if (!(prac.serviceIds ?? []).includes(type.serviceId)) reason = 'service'
  if (reason) throw new ActionError('unavailable', 409, { reason, practitionerId: prac.id })
  return { type: type.id, serviceId: type.serviceId, sessionsTotal, frequency: body.frequency, practitioner: prac, startDate: body.startDate, time, priceHalalas: body.priceHalalas }
}
/** Can `prac` take a plan session on `date` (leave / paused / licence / service)? → reason | null */
export function sessionBlock(prac, plan, date) {
  if (!prac) return 'notFound'
  if (prac.licence?.status !== 'verified') return 'licence'
  if (prac.paused) return 'paused'
  if (onLeave(prac, date)) return 'leave'
  if (!(prac.serviceIds ?? []).includes(plan.serviceId)) return 'service'
  return null
}

/** Re-date on-hold sessions on resume from `from` with the plan's frequency (map §7.8). */
export function resumeSessions(plan, from) {
  const held = (plan.sessions ?? []).filter((x) => x.status === 'on-hold')
  const dates = sessionDates(from, plan.frequency, held.length)
  let i = 0
  return (plan.sessions ?? []).map((x) => (x.status === 'on-hold' ? { ...x, status: 'scheduled', date: dates[i++], visitId: null } : x))
}

/** Plan log row. */
export const planLog = (kind, at, by, extra = {}) => ({ at, kind, by, ...extra })

/** Field (track-visit 'own') may act on their own visits only (403 otherwise). */
export function assertOwnOrFull(a) {
  check(a === 'full' || a === 'own', 'forbidden', 403)
}
