import { riyadhIso } from './pause'
import { dayOf as vehicleDayOf, kitsOkOn, workingCrew, outOfServiceOn, routeOf, routeEtas, coverageOf, canDoService } from './coverage'
import { eligibility, fromMin, toMin } from './homecare'

/**
 * v1.3 Cancel with options (brief CODE_CHAT_PROVIDER_PORTAL_V1_3_CANCEL_OPTIONS.md §5–§6). Pure rules for the
 * «اقترح موعد ثاني» offer on a booking or a Home care visit: deadline, too-late rule, holds, visit option ranking,
 * accept / decline / expire / withdraw transitions and the refund destination. Every clock rule takes `now`.
 *
 * The record is `timeOffer` (visits already have `suggest` = practitioner suggestions):
 *   { id, createdAt, createdBy, deadline, times: [{ startsAt } | { date, time, practitionerId, vehicleCode, eta }],
 *     note: { text, lang } | null, reason, reasonNote, refundDestination: 'wallet'|'original'|null, link, holds: [id],
 *     prevStatus, status: 'open'|'accepted'|'declined'|'expired'|'withdrawn', answeredAt, answer: { index } | null }
 *
 * Holds (map decision): not a separate collection. A live hold is derived from the open offer (its times) plus the
 * original row itself (status 'awaiting-patient' keeps its slot). `bookingHoldRows` / `visitHoldRows` turn open offers
 * into pseudo rows the slot search, the booking checks and visit eligibility treat as taken. A pseudo row carries the
 * offer's own row id, so the row's own checks (ignoreId / visit.id) never see its own holds. Releasing = the offer is
 * no longer 'open' (nothing to clean up, nothing to drift).
 */
const MIN = 60 * 1000
const ms = (t) => (typeof t === 'number' ? t : new Date(t).getTime())

export const AWAITING_PATIENT = 'awaiting-patient'
// 'cancelled' = the provider used «ألغِ الحين» while it was open.
export const OFFER_STATUSES = ['open', 'accepted', 'declined', 'expired', 'withdrawn', 'cancelled']
export const MAX_TIMES = 3
export const VISIT_OPTIONS = 4
export const DEADLINE_HOURS = 24
export const BEFORE_MIN = 120
export const BOOKING_REASONS = ['doctor-away', 'clinic-closed', 'emergency', 'other']
export const VISIT_REASONS = ['practitioner-away', 'clinic-closed', 'emergency', 'other']
export const DESTINATIONS = ['wallet', 'original']

/** Start (ms) of a booking ({ startsAt }) or a visit ({ date, time }). */
export const startOf = (row) => ms(row.startsAt ?? `${row.date}T${row.time}:00+03:00`)

/** Deadline (ISO +03:00) = min(createdAt + 24 h, start − 2 h). */
export const offerDeadline = (start, createdAt) => riyadhIso(Math.min(ms(createdAt) + DEADLINE_HOURS * 60 * MIN, ms(start) - BEFORE_MIN * MIN))
/**
 * Earliest start a suggested time may have (review B1): at least 2 h from now AND not before the reply deadline, so
 * every time is still ahead when the patient answers (a time before the deadline could be picked after it passed).
 */
export const offerEarliestMs = (start, now) => Math.max(ms(now) + BEFORE_MIN * MIN, ms(offerDeadline(start, now)))

/**
 * Why Suggest is disabled: 'live' (a visit already on the way / in session) · 'soon' (less than 2 h to the start) ·
 * 'sent' (an offer is already open: Cancel now) · 'plan' (a care-plan session: its time moves from the plan, brief
 * §15) · null = Suggest allowed.
 */
export function suggestBlock(row, now) {
  if (row?.timeOffer?.status === 'open') return 'sent'
  if (row?.planId) return 'plan'
  if (row?.status === 'on-the-way' || row?.status === 'in-session') return 'live'
  if (startOf(row) - ms(now) < BEFORE_MIN * MIN) return 'soon'
  return null
}

/** Minutes until the start (for «بعد 20 دقيقة»), ≥ 0. */
export const minutesToStart = (row, now) => Math.max(0, Math.ceil((startOf(row) - ms(now)) / MIN))

/** Refund eta key: wallet → 'wallet' (right away) · original Tamara → 'tamara' · original card / mada → 'card'. */
export const refundEtaKey = (destination, method) => (destination === 'wallet' ? 'wallet' : method === 'tamara' ? 'tamara' : method === 'cash' ? 'cash' : 'card')

/** An offer is live: open and before its deadline. */
export const offerLive = (offer, now) => Boolean(offer && offer.status === 'open' && ms(now) < ms(offer.deadline))
/** An open offer past its deadline (the expiry job closes it). */
export const offerDue = (offer, now) => Boolean(offer && offer.status === 'open' && ms(now) >= ms(offer.deadline))

/** Hours / minutes left before the deadline: { minutes, hours, under2h }. */
export function offerLeft(offer, now) {
  const m = Math.max(0, Math.floor((ms(offer.deadline) - ms(now)) / MIN))
  return { minutes: m, hours: Math.floor(m / 60), under2h: m < 120 }
}

// ── Holds (src/lib/domain/offer-holds.js, no imports so bookings.js / homecare.js can use them)
export { bookingHoldRows, withBookingHolds, visitHoldRows, withVisitHolds } from './offer-holds'
import { withVisitHolds } from './offer-holds'

/** Hold ids of an offer: the original + one per time («original», «t0», «t1»…). */
export const holdIds = (offerId, n) => [`${offerId}:original`, ...Array.from({ length: n }, (_, i) => `${offerId}:t${i}`)]

/** A short link code per offer (4 chars, no look-alikes), deterministic from the offer id + salt. */
const LINK_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export function linkCode(seed, used = new Set()) {
  let h = 2166136261
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  for (let salt = 0; salt < 1000; salt++) {
    let x = (h + salt * 2654435761) >>> 0
    let code = ''
    for (let i = 0; i < 4; i++) {
      code += LINK_ALPHABET[x % LINK_ALPHABET.length]
      x = (Math.floor(x / LINK_ALPHABET.length) ^ (x << 7)) >>> 0
    }
    if (!used.has(code)) return code
  }
  return String(seed).slice(-4).toUpperCase()
}
export const offerLink = (code) => `nabdi.sa/r/${code}`

/** Next TO-#### id. */
export function nextOfferId(rows = []) {
  const n = rows.reduce((m, r) => Math.max(m, Number(String(r?.timeOffer?.id ?? '').replace('TO-', '')) || 0), 0)
  return `TO-${String(n + 1).padStart(4, '0')}`
}

// ── Building + transitions (pure row patches) ──────────────────────────────────────────────────────────────────
/** A fresh open offer on `row` (booking or visit). */
export function newOffer(row, { id, now, by, times, note = null, reason, reasonNote = null, refundDestination = null, link }) {
  return {
    id, createdAt: now, createdBy: by, deadline: offerDeadline(startOf(row), now), times, note, reason, reasonNote: reasonNote ?? null,
    refundDestination, link, holds: holdIds(id, times.length), prevStatus: row.status, status: 'open', answeredAt: null, answer: null,
  }
}

/** Close an offer: status + answer stamp. */
export const closeOffer = (offer, status, at, answer = null) => ({ ...offer, status, answeredAt: at, answer })

/** Booking accepted time `index`: moves to the time, status 'rescheduled'. */
export function acceptBooking(b, index, at) {
  const t = b.timeOffer.times[index]
  return { ...b, status: 'rescheduled', rescheduledFrom: b.startsAt, startsAt: t.startsAt, timeOffer: closeOffer(b.timeOffer, 'accepted', at, { index }) }
}

/** Visit accepted option `index`: date / time / practitioner / vehicle = the option, status 'assigned'. */
export function acceptVisit(v, index, at) {
  const t = v.timeOffer.times[index]
  return {
    ...v, status: 'assigned', rescheduledFrom: { date: v.date, time: v.time, practitionerId: v.practitionerId, vehicleCode: v.vehicleCode ?? null },
    date: t.date, time: t.time, practitionerId: t.practitionerId, vehicleCode: t.vehicleCode, timeOffer: closeOffer(v.timeOffer, 'accepted', at, { index }),
  }
}

/** Withdrawn by the provider: back to the status it had before the offer. */
export const withdrawOffer = (row, at) => ({ ...row, status: row.timeOffer.prevStatus ?? 'confirmed', timeOffer: closeOffer(row.timeOffer, 'withdrawn', at) })

/** Declined / expired: the offer closes; the caller cancels the row (refund to timeOffer.refundDestination). */
export const endOffer = (row, how, at) => ({ ...row, timeOffer: closeOffer(row.timeOffer, how, at) })

// ── Visit options (Q6): any practitioner + vehicle that covers the time, best first ─────────────────────────────
const DAY_FROM = 8 * 60
const DAY_TO = 18 * 60
const GAP_MIN = 90

/**
 * Candidate options for a visit → [{ date, time, practitionerId, vehicleCode, eta: 'HH:MM', coverage: 'covered'|'late',
 * lateMin }], best first (covered before late, then earliest, then smallest ETA lead), at most VISIT_OPTIONS.
 * Times: every 30 min between 08:00 and 18:00 on `dates`, after now + 2 h (so the patient has time to answer) and
 * not the visit's own slot. For each time each vehicle of the branch is tried (its working crew must hold a
 * practitioner who does the service and is free, eligibility() with the other visits + live holds); coverage as v1.2
 * (vehicle service + kits + crew + ETA on the route with the visit inserted). One option per time (its best vehicle),
 * options at least 90 min apart on the same day, at most 2 per day, so the patient gets a real choice.
 * ctx: { vehicles, days, kitChecks, practitioners, services, visits, districts, now, dates }.
 */
export function visitOptions(visit, ctx) {
  const { vehicles = [], services = [], visits = [], now, dates = [] } = ctx
  const service = services.find((s) => s.id === visit.serviceId) ?? null
  const others = withVisitHolds(visits.filter((v) => v.id !== visit.id && v.holdOf !== visit.id))
  const earliest = offerEarliestMs(startOf(visit), now)
  const perTime = []
  for (const date of dates) {
    for (let m = DAY_FROM; m <= DAY_TO; m += 30) {
      const time = fromMin(m)
      if (date === visit.date && time === visit.time) continue
      if (ms(`${date}T${time}:00+03:00`) < earliest) continue
      let best = null
      for (const vehicle of vehicles) {
        if (visit.branchId && vehicle.branchId !== visit.branchId) continue
        const opt = tryOption(visit, { date, time, vehicle }, { ...ctx, service, others })
        if (opt && (!best || rankOf(opt) < rankOf(best) || (rankOf(opt) === rankOf(best) && lead(opt) < lead(best)))) best = opt
      }
      if (best) perTime.push(best)
    }
  }
  const sorted = perTime.sort((a, b) => rankOf(a) - rankOf(b) || (a.date + a.time).localeCompare(b.date + b.time) || lead(a) - lead(b))
  const picked = []
  for (const o of sorted) {
    if (picked.length >= VISIT_OPTIONS) break
    const sameDay = picked.filter((p) => p.date === o.date)
    if (sameDay.length >= 2) continue
    if (sameDay.some((p) => Math.abs(toMin(p.time) - toMin(o.time)) < GAP_MIN)) continue
    picked.push(o)
  }
  return picked
}

/** One (date, time, vehicle[, practitioner]) for a visit → option | null (covered or late only). */
function tryOption(visit, { date, time, vehicle, practitionerId = null }, ctx) {
  const { days = [], kitChecks = [], practitioners = [], districts = [], now, service, others } = ctx
  if (outOfServiceOn(vehicle, date)) return null
  const day = vehicleDayOf(days, vehicle.code, date)
  const crew = workingCrew(vehicle, day, practitioners, date)
  const doers = crew.filter((p) => canDoService(p, visit.serviceId) && (!practitionerId || p.id === practitionerId))
  if (!doers.length) return null
  const prac = doers
    .map((p) => ({ p, e: eligibility(p, { ...visit, date, time }, { visits: others, districts, now }) }))
    .filter((x) => x.e.ok)
    .sort((a, b) => Number(b.p.id === visit.practitionerId) - Number(a.p.id === visit.practitionerId) || a.p.id.localeCompare(b.p.id))[0]?.p
  if (!prac) return null
  const moved = { ...visit, date, time, vehicleCode: vehicle.code, practitionerId: prac.id, status: 'assigned', field: null }
  const route = routeOf(vehicle, null, [...others.filter((v) => v.vehicleCode === vehicle.code), moved], date)
  const drivesId = day?.location?.practitionerId ?? crew[0]?.id ?? null
  const startGrid = practitioners.find((p) => p.id === drivesId)?.location?.grid ?? null
  const etas = routeEtas(route, { districts, now, date, startGrid })
  const cov = coverageOf(moved, { vehicle, kitsOk: kitsOkOn(vehicle, kitChecks, date, now), crew, service, eta: etas.get(visit.id), date })
  if (!cov || (cov.state !== 'covered' && cov.state !== 'late')) return null
  return { date, time, practitionerId: prac.id, vehicleCode: vehicle.code, eta: cov.eta, coverage: cov.state, lateMin: cov.lateMin }
}

/**
 * Re-check one picked option when it is sent (at least now + 2 h away) or accepted (`accept`: only "still in the
 * future and still free" counts). A time someone took in between → null («ما عاد متاح»). ctx as visitOptions.
 */
export function checkVisitOption(visit, pick, ctx, { accept = false } = {}) {
  const vehicle = (ctx.vehicles ?? []).find((v) => v.code === pick?.vehicleCode)
  if (!vehicle || typeof pick.date !== 'string' || !/^\d{2}:\d{2}$/.test(pick.time ?? '')) return null
  const t = ms(`${pick.date}T${pick.time}:00+03:00`)
  if (Number.isNaN(t) || t <= ms(ctx.now) || (!accept && t < offerEarliestMs(startOf(visit), ctx.now))) return null
  const service = (ctx.services ?? []).find((s) => s.id === visit.serviceId) ?? null
  const others = withVisitHolds((ctx.visits ?? []).filter((v) => v.id !== visit.id && v.holdOf !== visit.id))
  return tryOption(visit, { date: pick.date, time: pick.time, vehicle, practitionerId: pick.practitionerId }, { ...ctx, service, others })
}
const rankOf = (o) => (o.coverage === 'covered' ? 0 : 1)
const lead = (o) => (o.eta ? Math.abs(toMin(o.time) - toMin(o.eta)) : 999)

/** Default checked options: the first MAX_TIMES covered ones (a late option starts unchecked). */
export function defaultChecked(options = []) {
  let n = 0
  return options.map((o) => (o.coverage === 'covered' && n < MAX_TIMES ? (n++, true) : false))
}

/** Validate a submitted times list (1–3, distinct, in the future after now). */
export function validTimes(times, now, key = 'startsAt') {
  if (!Array.isArray(times) || times.length < 1 || times.length > MAX_TIMES) return false
  const keys = times.map((t) => (key === 'startsAt' ? t?.startsAt : `${t?.date}T${t?.time}`))
  if (keys.some((k) => typeof k !== 'string')) return false
  if (new Set(keys).size !== keys.length) return false
  return times.every((t) => startOf(t) > ms(now))
}
