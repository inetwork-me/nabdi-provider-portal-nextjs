import 'server-only'
import { randomInt } from 'node:crypto'
import { readCollection } from './store'
import { ActionError } from './http'
import { check, findScoped, insertRow, patchRow, isCode6, assertNotLocked, recordWrongCode, clearWrongCodes } from './booking-actions'
import { outbox } from './schedule-actions'
import { contractRates } from './contract'
import { confirmPayment, insertPayment, issueInvoice, refundVisitPayment, takeVisitPayment } from './money'
import { addWorkingDays } from '@/lib/domain/availability'
import { addDays } from '@/lib/dates'
import { nextPaymentNo } from '@/lib/domain/ids'
import {
  DAILY_LIMITS, FREQUENCIES, MOBILE_RE, PLAN_TYPE_BY_ID, PRAC_SERVICES, PROFESSIONS, SCFHS_RE, SESSIONS_RANGE,
  eligibility, etaMinutes, fromMin, hhmmOf, initialsOf, kmBetween, maskMobile, minutesFrom, moneyClosed,
  moneyDue, moneyHeld, nextVisitNo, normalizeMobile, onLeave, refundFor, sessionDates, toMin, visitPayment,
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

/**
 * Branch ids in scope where the home-care module is on. Wave 6 Q3: ONLY the create paths use it (assign, auto-assign,
 * new-plan, add-session, add-practitioner): switching Home care off for a branch stops new items there, while its open
 * visits, care plans and their finishing actions (field status, code confirm, cancel, substitute, money) carry on.
 */
export const homeCareBranchIds = (s, branchIds) => branchIds.filter((id) => !(s.branches.find((b) => b.id === id)?.modulesOff ?? []).includes('home-care'))
/** Create paths only (Q3): 403 forbidden when Home care is switched off for `branchId`. */
export function assertHomeCareOn(s, branchId) {
  check(homeCareBranchIds(s, [branchId]).length === 1, 'forbidden', 403)
}
/**
 * Branch ids in scope whose Home care pages can be read (Wave 6 review M3): Home care on, or off but still «closing down»
 * (open visits / plans left; session branches[].closingModules). Reads only — creates keep homeCareBranchIds.
 */
export const homeCareReadIds = (s, branchIds) =>
  branchIds.filter((id) => {
    const b = s.branches.find((x) => x.id === id)
    return !(b?.modulesOff ?? []).includes('home-care') || (b?.closingModules ?? []).includes('home-care')
  })
/** A create in `branchId` is refused (Home care off there; M3 «closing down» rows show the reason 'closing'). */
export const homeCareClosing = (s, branchId) => homeCareBranchIds(s, [branchId]).length === 0

/**
 * The visit `id` in scope (404 otherwise) — every branch in scope, Home care on or off (Q3 carry-on). Field users
 * ('own'): only their own visits (404 for others, no leak).
 */
export async function findVisit(id, { s, branchIds, access: a }) {
  const v = await findScoped('visits', id, branchIds)
  if (a === 'own') {
    const pracs = await readCollection('practitioners')
    const me = pracs.find((p) => p.userId && p.userId === s.user?.id)
    check(me && v.practitionerId === me.id, 'notFound')
  }
  return v
}
export async function findPlan(id, { branchIds }) {
  return findScoped('carePlans', id, branchIds)
}
export async function findPrac(id, { branchIds }) {
  return findScoped('practitioners', id, branchIds)
}

/** Activity row helper. */
export const act = (type, at, by, extra = {}) => ({ at, type, by, ...extra })

const SEND_KEYS = ['sms', 'whatsapp', 'email', 'app']
/** The patient's profile channels as stored (never print). Use patientChannels() for anything that sends. */
export const profileChannels = (patient) => SEND_KEYS.filter((k) => patient?.channels?.[k])
/**
 * The channels a patient message goes on (S3, lead Q6: never app-only). Every Nabdi patient has a verified mobile, so
 * SMS is always available: when the profile has no non-app channel, SMS is added. → ordered keys (sms · whatsapp · email · app).
 */
export function patientChannels(patient) {
  const list = profileChannels(patient)
  return list.some((k) => k !== 'app') ? list : SEND_KEYS.filter((k) => k === 'sms' || list.includes(k))
}
/**
 * Validate a channel pick against the patient's channels (brief §6f): at least one (422 noChannel), each available
 * (422 noChannel { channel }), never app-only (422 appOnly). No `print` here (tracking link / approval request).
 * `wanted` null → every available channel (row menu «أرسل رابط التتبع»).
 */
export function pickChannels(wanted, patient) {
  const available = patientChannels(patient)
  const list = wanted == null ? available : wanted
  check(Array.isArray(list) && list.length > 0 && list.every((k) => typeof k === 'string'), 'noChannel')
  const uniq = [...new Set(list)]
  const bad = uniq.find((k) => !available.includes(k))
  if (bad) throw new ActionError('noChannel', 422, { channel: bad })
  check(uniq.some((k) => k !== 'app'), 'appOnly')
  return SEND_KEYS.filter((k) => uniq.includes(k))
}

/**
 * Tell the patient (mock outbox: patient id + channels only, never contacts). Every patient send goes through here
 * (S3): `channels` (an explicit pick, already validated) or patientChannels(patient); SMS is added if a list would be
 * app-only. → the channels used.
 */
export async function notifyPatient(kind, patient, { at, ref, channels = null, ...extra }) {
  const list = channels ?? patientChannels(patient)
  const safe = list.some((k) => k !== 'app') ? list : SEND_KEYS.filter((k) => k === 'sms' || list.includes(k))
  await outbox([{ at, kind, ref, to: { patientId: patient?.id ?? null }, channels: safe, ...extra }])
  return safe
}

/** A pending substitute request is withdrawn (the original reached the patient / the visit closed). */
export const withdrawSub = (x, now) => (x.substitution?.status === 'pending' ? { ...x.substitution, status: 'withdrawn', answeredAt: now } : x.substitution)

/** Eligibility of one practitioner for a visit, or 409 unavailable { reason }. */
export function assertEligible(prac, visit, ctx) {
  check(prac, 'notFound')
  const e = eligibility(prac, visit, ctx)
  if (!e.ok) throw new ActionError('unavailable', 409, { reason: e.reason, practitionerId: prac.id })
  return e
}

/** Assign `visit` to `prac` (manual or auto): status, activity, money held, outbox. → the new row. */
export async function assignVisit(visit, prac, { now, by, auto = false, patients }) {
  const rates = await contractRates() // §6.11 carry-over: the org contract, not the defaults
  const patient = patients.find((p) => p.id === visit.patientId)
  const row = await patchRow('visits', visit.id, (v) => ({
    ...v, status: 'assigned', practitionerId: prac.id, suggest: v.suggest, field: null, money: moneyHeld(v, rates),
    activity: [...(v.activity ?? []), act('assigned', now, by, { auto, practitionerId: prac.id })],
  }))
  await patchPlanSession(row, (sx) => ({ ...sx, practitionerId: prac.id, visitId: row.id }))
  const channels = await notifyPatient('visit-assigned', patient ?? { id: visit.patientId }, { at: now, ref: visit.id, practitionerId: prac.id })
  return { visit: row, channels }
}

/**
 * Substitute's arrival estimate: its km to the patient's district at SPEED_KMH → { km, etaMin, etaAt (HH:MM) }. It leaves
 * at `now`, or (S7) when its live visit ends (`freeAt` HH:MM from eligibility().busyWith); the km is from that visit's
 * district then.
 */
export function substituteEta(prac, visit, districts, now, busyWith = null, visits = []) {
  const d = districts.find((x) => x.id === visit.districtId)
  const from = busyWith ? districts.find((x) => x.id === visits.find((v) => v.id === busyWith.visitId)?.districtId)?.grid : null
  const km = kmBetween(from ?? prac.location?.grid, d?.grid)
  const etaMin = etaMinutes(km)
  const leave = busyWith ? toMin(busyWith.freeAt) : toMin(hhmmOf(now))
  const base = Math.max(leave, toMin(visit.time) - (etaMin ?? 0))
  return { km, etaMin, etaAt: etaMin == null ? null : fromMin(base + etaMin) }
}

// ── Money (S6) ───────────────────────────────────────────────────────────────────────────────────────────────────
/**
 * The `payments` row of a done visit (Wave 5 D1: a prepaid visit's row was written when the money was TAKEN — review S3:
 * takeVisitPayment when the visit is created — and is only confirmed here). Existing row → confirmedAt / settleWeek /
 * weekStart = the visit's confirmation (due that week); none (paid at the door: the money is taken now) → a new row
 * (visitPayment shape + D1 fields) with its gateway ref and its invoice issued now. Idempotent.
 * `visit.money.paymentId` points at it. → the payment row.
 */
export async function recordVisitPayment(visit, now) {
  const rates = await contractRates() // §6.11 carry-over: the org contract, not the defaults
  const [payments, plans] = await Promise.all([readCollection('payments'), readCollection('carePlans')])
  const had = payments.find((p) => p.visitId === visit.id && p.status !== 'void')
  const at = visit.confirmedAt ?? now
  let row
  if (had) {
    row = had.status === 'paid' ? await confirmPayment(had, at) : had
  } else {
    const plan = visit.planId ? plans.find((p) => p.id === visit.planId) : null
    const base = visitPayment(visit, { id: nextPaymentNo(payments), now, plan, rates })
    row = await insertPayment({
      ...base, source: 'home-care', practitionerId: visit.practitionerId ?? null, serviceId: visit.serviceId ?? null,
      confirmedAt: base.status === 'paid' ? at : null,
    })
    if (row.status === 'paid') await issueInvoice(row, now)
  }
  await patchRow('visits', visit.id, (x) => ({ ...x, money: { ...(x.money ?? {}), paymentId: row.id } }))
  return row
}

// ── Plan sessions → visits (S6, lead Q2) ─────────────────────────────────────────────────────────────────────────
const OPEN_PLAN_VISIT = ['awaiting-assignment', 'assigned']
const fresh6 = (visits) => {
  const used = new Set(visits.map((v) => v.code).filter(Boolean))
  let c
  do c = String(randomInt(100000, 1000000))
  while (used.has(c))
  return c
}
/** Assign to the session's practitioner when eligible (live rules, S7), else awaiting assignment. */
function planAssignee(v, practitionerId, { practitioners, work, districts, now }) {
  const prac = practitioners.find((p) => p.id === practitionerId && p.branchId === v.branchId)
  const e = prac ? eligibility(prac, v, { visits: work, districts, now }) : null
  return e?.ok ? prac.id : null
}
/**
 * Make the plan's visits match its sessions: every scheduled session of an active plan has one visit (assigned to the
 * session practitioner when free, else awaiting-assignment), priced at the session price, paid when the plan is paid.
 * A session keeps its open visit (date / time / price / practitioner follow the session); sessions without one reuse a
 * spare open visit of the plan (date order) or get a new visit (source 'plan'). Spare open visits (awaiting / assigned:
 * never on the way / in session) are cancelled: cancelReason `cancelReason`, refund when prepaid, money closed, pending
 * substitute withdrawn. A paused or done plan wants no open visits. No patient message here (the caller sends one).
 * Call under the store lock after the plan row is saved. → { plan, created[ids], updated[ids], cancelled[{ id, refundHalalas }] }
 */
export async function syncPlanVisits(planId, { now, by, cancelReason = 'plan-edited' }) {
  const rates = await contractRates() // §6.11 carry-over: the org contract, not the defaults
  const [plans, visits, practitioners, districts, patients, services] = await Promise.all(
    ['carePlans', 'visits', 'practitioners', 'districts', 'patients', 'services'].map((c) => readCollection(c)),
  )
  const plan = plans.find((p) => p.id === planId)
  if (!plan) return { plan: null, created: [], updated: [], cancelled: [] }
  const patient = patients.find((p) => p.id === plan.patientId)
  const mine = visits.filter((v) => v.planId === plan.id)
  const byId = new Map(mine.map((v) => [v.id, v]))
  const linkedOk = (s) => {
    const v = s.visitId ? byId.get(s.visitId) : null
    return v && v.status !== 'cancelled' ? v : null
  }
  const scheduled = (plan.sessions ?? []).filter((s) => s.status === 'scheduled').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time) || a.no - b.no)
  const wanted = plan.status === 'active' ? scheduled : scheduled.filter((s) => linkedOk(s) && !OPEN_PLAN_VISIT.includes(linkedOk(s).status))
  const used = new Set(wanted.map((s) => linkedOk(s)?.id).filter(Boolean))
  const pool = mine.filter((v) => OPEN_PLAN_VISIT.includes(v.status) && !used.has(v.id)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  const work = visits.map((v) => ({ ...v }))
  const env = { practitioners, work, districts, now }
  const durationOf = (id) => services.find((x) => x.id === id)?.durationMin ?? 60
  const links = new Map()
  const created = []
  const updated = []
  const cancelled = []
  for (const s of wanted) {
    const price = s.priceHalalas ?? plan.priceHalalas
    let v = linkedOk(s)
    if (!v && pool.length) v = pool.shift()
    if (v) {
      links.set(s.no, v.id)
      if (!OPEN_PLAN_VISIT.includes(v.status)) continue
      const moved = v.date !== s.date || v.time !== s.time || v.sessionNo !== s.no || v.priceHalalas !== price || (v.practitionerId ?? null) !== (s.practitionerId ?? null)
      if (!moved) continue
      const draft = { ...v, date: s.date, time: s.time, sessionNo: s.no, priceHalalas: price }
      const w = work.findIndex((x) => x.id === v.id)
      if (w >= 0) work[w] = { ...draft, status: 'awaiting-assignment', practitionerId: null }
      const pid = planAssignee(draft, s.practitionerId, env)
      const next = {
        ...draft, practitionerId: pid, status: pid ? 'assigned' : 'awaiting-assignment', substitution: withdrawSub(draft, now),
        money: moneyHeld(draft, rates),
        activity: [...(draft.activity ?? []), act('plan-updated', now, by, { planId: plan.id, practitionerId: pid })],
      }
      if (w >= 0) work[w] = next
      await patchRow('visits', v.id, () => next)
      updated.push(v.id)
      continue
    }
    const base = {
      id: nextVisitNo(work), branchId: plan.branchId, patientId: plan.patientId, serviceId: plan.serviceId, districtId: patient?.districtId ?? null,
      date: s.date, time: s.time, durationMin: durationOf(plan.serviceId),
      channel: plan.payment?.channel ?? 'nabdi', payment: plan.payment?.payment === 'clinic' ? 'clinic' : 'online',
      paid: Boolean(plan.payment?.paid) && !s.extra && s.paid !== false, priceHalalas: price,
      planId: plan.id, sessionNo: s.no, practitionerId: null, status: 'awaiting-assignment', field: null, suggest: null, substitution: null,
      code: fresh6(work), confirmedAt: null, doneAt: null, cancelledAt: null, cancelReason: null, cancelledBy: null, refund: null,
      money: null, note: null, trackingSentAt: null, activity: [act('requested', now, by, { channel: 'plan', planId: plan.id })],
      createdAt: now, source: 'plan',
    }
    const pid = planAssignee(base, s.practitionerId, env)
    const row = {
      ...base, practitionerId: pid, status: pid ? 'assigned' : 'awaiting-assignment', money: moneyHeld(base, rates),
      activity: pid ? [...base.activity, act('assigned', now, by, { auto: true, practitionerId: pid, plan: true })] : base.activity,
    }
    work.push(row)
    await insertRow('visits', row)
    // Review S3: a session of a paid plan is prepaid: its held row + invoice exist from the moment the visit does.
    const pay = await takeVisitPayment(row, now)
    if (pay) await patchRow('visits', row.id, (x) => ({ ...x, money: { ...(x.money ?? {}), paymentId: pay.id } }))
    links.set(s.no, row.id)
    created.push(row.id)
  }
  for (const v of pool) {
    const refund = refundFor(v, cancelReason, now)
    if (refund) await refundVisitPayment(v.id, { now, reason: 'cancelled-by-us' })
    await patchRow('visits', v.id, (x) => ({
      ...x, status: 'cancelled', cancelledAt: now, cancelledBy: by, cancelReason, refund, money: moneyClosed(x, rates), substitution: withdrawSub(x, now),
      activity: [...(x.activity ?? []), act('cancelled', now, by, { reason: cancelReason, refundHalalas: refund?.amountHalalas ?? 0 })],
    }))
    cancelled.push({ id: v.id, refundHalalas: refund?.amountHalalas ?? 0 })
  }
  const next = await patchRow('carePlans', plan.id, (p) => ({
    ...p,
    sessions: (p.sessions ?? []).map((s) => {
      if (links.has(s.no)) return { ...s, visitId: links.get(s.no) }
      if (s.visitId && cancelled.some((c) => c.id === s.visitId)) return { ...s, visitId: null }
      return s
    }),
  }))
  return { plan: next, created, updated, cancelled }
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

/** Tell the patient a pending substitute request she no longer needs to answer was withdrawn (B1). */
async function tellWithdrawn(before, after, { now, patients }) {
  if (before.substitution?.status !== 'pending' || after.substitution?.status !== 'withdrawn') return
  const patient = patients.find((p) => p.id === before.patientId) ?? { id: before.patientId }
  await notifyPatient('substitute-withdrawn', patient, { at: now, ref: before.id, practitionerId: before.substitution.to, reason: after.status })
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
 * Plan visits move their session: arrived → in-session, done → done, not-home → missed (S2). arrived / done / not-home
 * withdraw a pending substitute request (B1; outbox substitute-withdrawn). done writes the `payments` row (S6).
 */
export async function fieldEvent(v, body, { now, by, userId, districts, practitioners, patients = [] }) {
  const rates = await contractRates() // §6.11 carry-over: the org contract, not the defaults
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
    const row = await patchRow('visits', v.id, (x) => ({
      ...x, status: 'in-session', field: { ...f, arrivedAt: now, checkInBy: 'location', lateMin: 0, at: now }, substitution: withdrawSub(x, now),
      activity: [...(x.activity ?? []), act('arrived', now, by, { checkInBy: 'location' })],
    }))
    await patchPlanSession(row, (sx) => ({ ...sx, status: 'in-session', visitId: row.id }))
    await tellWithdrawn(v, row, { now, patients })
    return row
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
      ...x, status: 'done', doneAt: now, money: moneyDue(x, x.confirmedAt, rates), field: { ...(x.field ?? {}), at: now }, substitution: withdrawSub(x, now),
      activity: [...(x.activity ?? []), act('done', now, by)],
    }))
    await patchPlanSession(row, (sx) => ({ ...sx, status: 'done', confirmedAt: row.confirmedAt, visitId: row.id }))
    await tellWithdrawn(v, row, { now, patients })
    const payment = await recordVisitPayment(row, now)
    return { ...row, money: { ...row.money, paymentId: payment.id } }
  }
  if (e === 'not-home') {
    check(['on-the-way', 'in-session'].includes(v.status) && !v.confirmedAt, 'wrongStatus')
    const timeLoggedMin = f.leftAt ? Math.max(0, minutesFrom(f.leftAt, now)) : 0
    const row = await patchRow('visits', v.id, (x) => ({
      ...x, status: 'not-home', field: { ...(x.field ?? {}), notHomeAt: now, timeLoggedMin, at: now },
      refund: refundFor(x, 'patient-not-home', now), money: moneyClosed(x, rates), substitution: withdrawSub(x, now),
      activity: [...(x.activity ?? []), act('not-home', now, by, { timeLoggedMin })],
    }))
    if (row.refund) await refundVisitPayment(v.id, { now, reason: 'patient-not-home', causedBy: 'patient' })
    await patchPlanSession(row, (sx) => ({ ...sx, status: 'missed', visitId: row.id }))
    await tellWithdrawn(v, row, { now, patients })
    return row
  }
  throw new ActionError('invalidBody', 400)
}

// ── Practitioner form ────────────────────────────────────────────────────────────────────────────────────────
const isName = (v) => v && typeof v === 'object' && ['ar', 'en'].every((k) => typeof v[k] === 'string' && v[k].trim().length >= 2 && v[k].length <= 80)
/**
 * Validate the Add / Edit practitioner body → clean fields. One-language names are accepted as a string and copied to
 * both languages. 422 invalidLicence (SCFHS NN-XX-NNNNN) · 422 invalidMobile · 400 invalidBody · 403 forbidden (branch).
 * `edit` (the stored row): a missing / blank `mobile` keeps the stored number (S10).
 */
export function pracFields(body, { s, branchIds, districts, edit = null }) {
  const name = typeof body.name === 'string' ? { ar: body.name.trim(), en: body.name.trim() } : body.name
  check(isName(name))
  check(['m', 'f'].includes(body.sex) && PROFESSIONS.includes(body.profession))
  const scfhs = String(body.scfhs ?? '').trim().toUpperCase()
  check(SCFHS_RE.test(scfhs), 'invalidLicence')
  // S10: Edit keeps the stored mobile unless a new one is typed (the browser never holds the full number).
  const keep = edit && (body.mobile == null || String(body.mobile).trim() === '')
  const mobile = keep ? edit.mobile : normalizeMobile(body.mobile)
  check(mobile && MOBILE_RE.test(mobile), 'invalidMobile')
  const branchId = body.branchId ?? s.branch?.id
  // Q3: a new practitioner (or a move) needs Home care on in that branch; editing one in place keeps working after it is off.
  check(edit && branchId === edit.branchId ? branchIds.includes(branchId) : homeCareBranchIds(s, branchIds).includes(branchId), 'forbidden', 403)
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
