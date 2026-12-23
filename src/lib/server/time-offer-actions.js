import 'server-only'
import { readCollection, withStoreLock } from './store'
import { ActionError } from './http'
import { check, patchRow, shortText, isIsoDateTime, clientRow } from './booking-actions'
import { outbox } from './schedule-actions'
import { closedReason, offeredSlot } from './bookings'
import { ctxFor, readScheduleSets } from './schedule'
import { contractRates } from './contract'
import { refundBookingPayment, refundVisitPayment } from './money'
import { act, clientVisit, patchPlanSession, patientChannels, withdrawSub } from './homecare-actions'
import { addNotification } from './notifications'
import { activity, dayOf, slotTaken } from '@/lib/domain/bookings'
import { moneyClosed } from '@/lib/domain/homecare'
import { riyadhIso } from '@/lib/domain/pause'
import { addDays } from '@/lib/dates'
import {
  AWAITING_PATIENT, BEFORE_MIN, BOOKING_REASONS, VISIT_REASONS, DESTINATIONS, newOffer, nextOfferId, linkCode, offerLink, validTimes,
  suggestBlock, acceptBooking, acceptVisit, withdrawOffer, endOffer, offerDue, refundEtaKey, checkVisitOption, startOf, minutesToStart,
  offerDeadline, offerEarliestMs, visitOptions, defaultChecked,
} from '@/lib/domain/time-offer'

/**
 * v1.3 Cancel with options: the server half (brief §5, §6, §9.1). Every function runs inside the action's store lock,
 * except expireStaleOffers (takes the lock itself, like expireStaleRequests).
 *
 * Outbox: one row per message with its channels (the app-wide shape; a row per channel would make the app row
 * app-only, against the S3 rule): { kind, ref, to: { patientId }, channels, offerId, … }. Channels = the patient's own
 * (patientChannels: never app-only; email only when on file).
 * Activity (bookings + visits): offer-sent { count, channels } · offer-accepted { index, to } · offer-declined ·
 * offer-expired · offer-withdrawn · cancelled { reason, note, destination, etaKey, refundHalalas, after? }.
 */
const MIN = 60 * 1000
const BOOKING_OPEN = ['confirmed', 'rescheduled']
const VISIT_OPEN = ['awaiting-assignment', 'assigned', 'on-the-way']

// ── shared bits ─────────────────────────────────────────────────────────────────────────────────────────────────
async function patientOf(id) {
  return (await readCollection('patients')).find((p) => p.id === id) ?? { id }
}
async function sendPatient(kind, patient, extra) {
  const channels = patientChannels(patient)
  await outbox([{ kind, to: { patientId: patient.id }, channels, ...extra }])
  return channels
}
/** The online payment row of a booking / visit (paid, not refunded in full), or null (pays at the clinic). */
async function onlinePayment({ bookingId = null, visitId = null }) {
  const rows = await readCollection('payments')
  const p = rows.find((x) => (bookingId ? x.bookingId === bookingId && !x.caseId : x.visitId === visitId) && x.status === 'paid' && x.payment === 'online')
  return p && p.amountHalalas - (p.refundedHalalas ?? 0) > 0 ? p : null
}
/** Money facts the dialog shows: { paidOnline, amountHalalas, method }. */
export async function moneyOf(kind, row) {
  const p = await onlinePayment(kind === 'booking' ? { bookingId: row.id } : { visitId: row.id })
  return p ? { paidOnline: true, amountHalalas: p.amountHalalas - (p.refundedHalalas ?? 0), method: p.method } : { paidOnline: false, amountHalalas: 0, method: null }
}
function checkReason(kind, body) {
  const list = kind === 'booking' ? BOOKING_REASONS : VISIT_REASONS
  check(body.reason == null || list.includes(body.reason))
  check(shortText(body.reasonNote, 300) && shortText(body.note, 300))
}
async function checkDestination(kind, row, dest) {
  const money = await moneyOf(kind, row)
  if (money.paidOnline) check(DESTINATIONS.includes(dest), 'destinationRequired', 422)
  else check(dest == null || DESTINATIONS.includes(dest))
  return money.paidOnline ? dest : null
}
const usedLinks = (rows) => new Set(rows.map((r) => r.timeOffer?.link?.split('/').pop()).filter(Boolean))
const noteOf = (body) => (typeof body.note === 'string' && body.note.trim() ? { text: body.note.trim(), lang: /[\u0600-\u06FF]/.test(body.note) ? 'ar' : 'en' } : null)

/** Refund of a cancel: { refund, amountHalalas, destination, etaKey } (nothing paid online → zeros). */
async function refundOf(kind, row, { now, destination, auto, by, reason }) {
  const r = kind === 'booking'
    ? await refundBookingPayment(row.id, { now, reason, destination: destination ?? undefined, auto, by })
    : await refundVisitPayment(row.id, { now, reason, destination: destination ?? undefined, auto, by })
  const refund = r?.refund ?? null
  return { refund, amountHalalas: refund?.amountHalalas ?? 0, destination: refund ? refund.destination : null, etaKey: refund ? refundEtaKey(refund.destination, refund.method) : null }
}
/** Toast / notification key of a cancel: wallet · card (card, mada and Tamara: the copy reads the etaKey) · none. */
export const cancelToastKey = (money) => (!money.amountHalalas ? 'none' : money.destination === 'wallet' ? 'wallet' : 'card')

// ── bookings ────────────────────────────────────────────────────────────────────────────────────────────────────
/** Re-check each suggested booking time; → indexes no longer free (slot taken / off the grid / too soon). */
async function takenBookingTimes(b, times, now) {
  const ctx = ctxFor(await readScheduleSets(), b.branchId)
  const [bookings, requests] = await Promise.all([readCollection('bookings'), readCollection('requests')])
  const rows = [...bookings, ...requests]
  const out = []
  times.forEach((t, i) => {
    const want = { doctorId: b.doctorId, startsAt: t.startsAt, durationMin: b.durationMin ?? 30, ignoreId: b.id }
    const closed = closedReason(ctx, { date: dayOf(t.startsAt), doctorId: b.doctorId, clinicId: b.clinicId ?? null })
    const slot = ['closed', 'holiday', 'leave'].includes(closed) ? null : offeredSlot(rows, now, { ...want, clinicId: b.clinicId ?? null }, ctx)
    const soon = Date.parse(t.startsAt) < offerEarliestMs(startOf(b), now)
    if (soon || !slot || slot.disabled || slotTaken(rows, want)) out.push(i)
  })
  return out
}

/** POST bookings/offer-times: suggest 1–3 times (Suggest «أرسل الاقتراح»). */
export async function offerBookingTimes(b, body, { now, user }) {
  check(BOOKING_OPEN.includes(b.status) && !b.checkedInAt, 'wrongStatus')
  check(!suggestBlock(b, now), 'tooLate', 409)
  check(validTimes(body.times, now) && body.times.every((t) => isIsoDateTime(t.startsAt)))
  checkReason('booking', body)
  const times = body.times.map((t) => ({ startsAt: t.startsAt }))
  const taken = await takenBookingTimes(b, times, now)
  if (taken.length) throw new ActionError('slotTaken', 409, { taken })
  const refundDestination = await checkDestination('booking', b, body.refundDestination)
  const all = await readCollection('bookings')
  const visits = await readCollection('visits')
  const id = nextOfferId([...all, ...visits])
  const link = offerLink(linkCode(id, usedLinks([...all, ...visits])))
  const offer = newOffer(b, { id, now, by: user.id, times, note: noteOf(body), reason: body.reason ?? null, reasonNote: body.reasonNote ?? null, refundDestination, link })
  const patient = await patientOf(b.patientId)
  const channels = await sendPatient('time-offer-sent', patient, { ref: b.id, at: now, offerId: id, link, deadline: offer.deadline, times: times.map((t) => t.startsAt) })
  const booking = await patchRow('bookings', b.id, (x) => ({
    ...x, status: AWAITING_PATIENT, timeOffer: offer, activity: [...x.activity, activity('offer-sent', now, user.id, { count: times.length, channels })],
  }))
  return { booking: clientRow(booking), channels, toast: 'sent', deadline: offer.deadline }
}

/** POST bookings/withdraw-offer: back to the original time; holds released; the patient is told. */
export async function withdrawBookingOffer(b, { now, user }) {
  check(b.status === AWAITING_PATIENT && b.timeOffer?.status === 'open', 'wrongStatus')
  const patient = await patientOf(b.patientId)
  const channels = await sendPatient('time-offer-withdrawn', patient, { ref: b.id, at: now, offerId: b.timeOffer.id, startsAt: b.startsAt })
  const booking = await patchRow('bookings', b.id, (x) => ({ ...withdrawOffer(x, now), activity: [...x.activity, activity('offer-withdrawn', now, user.id, { channels })] }))
  return { booking: clientRow(booking), channels, toast: 'withdrawn' }
}

/**
 * Cancel a booking (direct «ألغِ الموعد», «ألغِ الحين» on a waiting one, or a declined / expired offer). → { booking,
 * refund, money, channels }. `after` = 'declined' | 'expired' (auto, money to the offer's destination).
 */
export async function cancelBookingWith(b, { now, by, reason = null, note = null, destination = null, after = null }) {
  const waiting = b.status === AWAITING_PATIENT
  if (waiting && !after) destination = destination ?? b.timeOffer?.refundDestination ?? null
  const money = await refundOf('booking', b, { now, destination, auto: Boolean(after) || destination == null, by, reason: 'cancelled-by-us' })
  const patient = await patientOf(b.patientId)
  const channels = await sendPatient(after === 'expired' ? 'time-offer-expired' : after === 'declined' ? 'time-offer-declined' : 'booking-cancelled', patient, {
    ref: b.id, at: now, reason: reason ?? b.timeOffer?.reason ?? null, refundHalalas: money.amountHalalas, destination: money.destination, etaKey: money.etaKey,
  })
  const booking = await patchRow('bookings', b.id, (x) => {
    const closed = x.timeOffer?.status === 'open' ? endOffer(x, after ?? 'cancelled', now) : x
    const ev = after ? [activity(`offer-${after}`, now, 'patient', after === 'expired' ? { deadline: x.timeOffer?.deadline ?? null } : {})] : []
    return {
      ...closed, status: 'cancelled', cancelledAt: now, cancelledBy: after ? null : by, cancelReason: reason ?? x.timeOffer?.reason ?? null, cancelNote: note ?? null,
      activity: [...x.activity, ...ev, activity('cancelled', now, after ? null : by, { reason: reason ?? x.timeOffer?.reason ?? null, note, destination: money.destination, etaKey: money.etaKey, refundHalalas: money.amountHalalas, channels, after })],
    }
  })
  return { booking: clientRow(booking), refund: money.refund, money, channels, toast: `cancelled.${cancelToastKey(money)}` }
}

// ── visits ──────────────────────────────────────────────────────────────────────────────────────────────────────
/** Context for visit options / checks (one read). */
export async function visitOptionCtx(now) {
  const names = ['vehicles', 'vehicleDays', 'kitChecks', 'practitioners', 'services', 'visits', 'districts']
  const [vehicles, days, kitChecks, practitioners, services, visits, districts] = await Promise.all(names.map((c) => readCollection(c)))
  return { vehicles, days, kitChecks, practitioners, services, visits, districts, now }
}

/** POST home-care/offer-times: suggest 1–3 (time, practitioner, vehicle) options. */
export async function offerVisitTimes(v, body, { now, user }) {
  check(!['on-the-way', 'in-session'].includes(v.status), 'tooLate', 409)
  check(['assigned', 'awaiting-assignment'].includes(v.status), 'wrongStatus')
  check(!suggestBlock(v, now), 'tooLate', 409)
  check(validTimes(body.times, now, 'date'))
  checkReason('visit', body)
  const ctx = await visitOptionCtx(now)
  const checked = body.times.map((t) => checkVisitOption(v, t, ctx))
  const taken = checked.map((c, i) => (c ? null : i)).filter((i) => i != null)
  if (taken.length) throw new ActionError('slotTaken', 409, { taken })
  const refundDestination = await checkDestination('visit', v, body.refundDestination)
  const bookings = await readCollection('bookings')
  const id = nextOfferId([...bookings, ...ctx.visits])
  const link = offerLink(linkCode(id, usedLinks([...bookings, ...ctx.visits])))
  const times = checked.map((c) => ({ date: c.date, time: c.time, practitionerId: c.practitionerId, vehicleCode: c.vehicleCode, eta: c.eta }))
  const offer = newOffer(v, { id, now, by: user.id, times, note: noteOf(body), reason: body.reason ?? null, reasonNote: body.reasonNote ?? null, refundDestination, link })
  const patient = await patientOf(v.patientId)
  const channels = await sendPatient('visit-time-offer-sent', patient, { ref: v.id, at: now, offerId: id, link, deadline: offer.deadline, times })
  const visit = await patchRow('visits', v.id, (x) => ({
    ...x, status: AWAITING_PATIENT, timeOffer: offer, substitution: withdrawSub(x, now), activity: [...(x.activity ?? []), act('offer-sent', now, user.id, { count: times.length, channels })],
  }))
  return { visit: clientVisit(visit), channels, toast: 'sent', deadline: offer.deadline }
}

export async function withdrawVisitOffer(v, { now, user }) {
  check(v.status === AWAITING_PATIENT && v.timeOffer?.status === 'open', 'wrongStatus')
  const patient = await patientOf(v.patientId)
  const channels = await sendPatient('visit-time-offer-withdrawn', patient, { ref: v.id, at: now, offerId: v.timeOffer.id, date: v.date, time: v.time })
  const visit = await patchRow('visits', v.id, (x) => ({ ...withdrawOffer(x, now), activity: [...(x.activity ?? []), act('offer-withdrawn', now, user.id, { channels })] }))
  return { visit: clientVisit(visit), channels, toast: 'withdrawn' }
}

/** Cancel a visit with the v1.3 fields (direct, «ألغِ الحين», or after a declined / expired offer). */
export async function cancelVisitWith(v, { now, by, reason = null, note = null, destination = null, after = null }) {
  const waiting = v.status === AWAITING_PATIENT
  if (waiting && !after) destination = destination ?? v.timeOffer?.refundDestination ?? null
  const rates = await contractRates()
  const money = await refundOf('visit', v, { now, destination, auto: Boolean(after) || destination == null, by, reason: 'cancelled-by-us' })
  const patient = await patientOf(v.patientId)
  const channels = await sendPatient(after === 'expired' ? 'visit-time-offer-expired' : after === 'declined' ? 'visit-time-offer-declined' : 'visit-cancelled', patient, {
    ref: v.id, at: now, reason: reason ?? v.timeOffer?.reason ?? null, refundHalalas: money.amountHalalas, destination: money.destination, etaKey: money.etaKey,
  })
  const refund = money.refund ? { auto: money.refund.auto, reason: 'provider-caused', amountHalalas: money.amountHalalas, status: money.refund.status, at: now, destination: money.destination } : null
  const visit = await patchRow('visits', v.id, (x) => {
    const closed = x.timeOffer?.status === 'open' ? endOffer(x, after ?? 'cancelled', now) : x
    const ev = after ? [act(`offer-${after}`, now, 'patient', after === 'expired' ? { deadline: x.timeOffer?.deadline ?? null } : {})] : []
    return {
      ...closed, status: 'cancelled', cancelledAt: now, cancelledBy: after ? null : by, cancelReason: reason ?? x.timeOffer?.reason ?? 'provider', cancelNote: note ?? null,
      refund, money: moneyClosed(x, rates), substitution: withdrawSub(x, now),
      activity: [...(x.activity ?? []), ...ev, act('cancelled', now, after ? null : by, { refundHalalas: money.amountHalalas, reason: reason ?? x.timeOffer?.reason ?? null, destination: money.destination, etaKey: money.etaKey, after })],
    }
  })
  await patchPlanSession(visit, (sx) => ({ ...sx, status: 'cancelled' }))
  return { visit: clientVisit(visit), refund, money, channels, toast: `cancelled.${cancelToastKey(money)}` }
}

// ── the patient's answer (demo controls now; the link page later) ──────────────────────────────────────────────
/** Find the row that carries offer `offerId` → { kind, row } | null. */
export async function findOffer(offerId) {
  if (typeof offerId !== 'string' || !/^TO-\d{4,}$/.test(offerId)) return null
  const b = (await readCollection('bookings')).find((x) => x.timeOffer?.id === offerId)
  if (b) return { kind: 'booking', row: b }
  const v = (await readCollection('visits')).find((x) => x.timeOffer?.id === offerId)
  return v ? { kind: 'visit', row: v } : null
}

const NOTIFY_KIND = { booking: { accepted: 'offer-accepted', declined: 'offer-declined', expired: 'offer-expired' }, visit: { accepted: 'visit-offer-accepted', declined: 'visit-offer-declined', expired: 'visit-offer-expired' } }
async function notifyProvider(kind, how, row, { now, money = null, index = null }) {
  await addNotification({ kind: NOTIFY_KIND[kind][how], ref: row.id, branchId: row.branchId, data: { patientId: row.patientId, index, amountHalalas: money?.amountHalalas ?? 0, destination: money?.destination ?? null, etaKey: money?.etaKey ?? null, method: money?.method ?? null, at: now } }, { now })
}

/**
 * answer: an index (0–2) = picked that time · 'decline' · 'expire' (the demo «خلّه ينتهي»: the same as the expiry job,
 * stamped now: the demo clock stays fixed, so nothing lands in the future; review S4). → { kind, booking | visit, toast, money? }.
 */
export async function answerOffer(offerId, answer, { now }) {
  const hit = await findOffer(offerId)
  check(hit, 'notFound')
  const { kind, row } = hit
  check(row.timeOffer.status === 'open' && row.status === AWAITING_PATIENT, 'offerClosed', 409)
  if (answer === 'expire') return expireOne(kind, row, now)
  check(Date.parse(now) < Date.parse(row.timeOffer.deadline), 'offerClosed', 409)
  if (answer === 'decline') {
    const r = kind === 'booking' ? await cancelBookingWith(row, { now, by: null, destination: row.timeOffer.refundDestination, after: 'declined' }) : await cancelVisitWith(row, { now, by: null, destination: row.timeOffer.refundDestination, after: 'declined' })
    await notifyProvider(kind, 'declined', row, { now, money: r.money })
    return { kind, ...r, toast: 'declined' }
  }
  check(Number.isInteger(answer) && answer >= 0 && answer < row.timeOffer.times.length)
  const patient = await patientOf(row.patientId)
  if (kind === 'booking') {
    const t = row.timeOffer.times[answer]
    const taken = slotTaken([...(await readCollection('bookings')), ...(await readCollection('requests'))].filter((x) => x.id !== row.id), { doctorId: row.doctorId, startsAt: t.startsAt, durationMin: row.durationMin ?? 30 })
    // A time that has already passed can't be taken (review B1).
    check(!taken && Date.parse(t.startsAt) > Date.parse(now), 'slotTaken', 409)
    const channels = await sendPatient('time-offer-accepted', patient, { ref: row.id, at: now, offerId, startsAt: t.startsAt })
    const booking = await patchRow('bookings', row.id, (x) => ({ ...acceptBooking(x, answer, now), activity: [...x.activity, activity('offer-accepted', now, 'patient', { index: answer, from: x.startsAt, to: t.startsAt, channels })] }))
    await notifyProvider(kind, 'accepted', booking, { now, index: answer })
    return { kind, booking: clientRow(booking), channels, toast: 'accepted' }
  }
  const ctx = await visitOptionCtx(now)
  const pick = checkVisitOption(row, row.timeOffer.times[answer], ctx, { accept: true })
  check(pick, 'slotTaken', 409)
  const t = row.timeOffer.times[answer]
  const channels = await sendPatient('visit-time-offer-accepted', patient, { ref: row.id, at: now, offerId, date: t.date, time: t.time, practitionerId: t.practitionerId })
  const visit = await patchRow('visits', row.id, (x) => ({ ...acceptVisit(x, answer, now), activity: [...(x.activity ?? []), act('offer-accepted', now, 'patient', { index: answer, to: { date: t.date, time: t.time }, practitionerId: t.practitionerId, vehicleCode: t.vehicleCode, channels })] }))
  await patchPlanSession(visit, (sx) => ({ ...sx, date: t.date, time: t.time, practitionerId: t.practitionerId }))
  await notifyProvider(kind, 'accepted', visit, { now, index: answer })
  return { kind, visit: clientVisit(visit), channels, toast: 'accepted' }
}

/** Expire one open offer at `at` (its deadline): cancel, money to the offer's destination, provider notified. */
async function expireOne(kind, row, at) {
  const r = kind === 'booking' ? await cancelBookingWith(row, { now: at, by: null, destination: row.timeOffer.refundDestination, after: 'expired' }) : await cancelVisitWith(row, { now: at, by: null, destination: row.timeOffer.refundDestination, after: 'expired' })
  await notifyProvider(kind, 'expired', row, { now: at, money: r.money })
  return { kind, ...r, toast: 'expired' }
}

/**
 * Lazy expiry job (same pattern as expireStaleRequests: a check on read; never writes with the fixed demo clock unless
 * an offer's deadline is behind it). Call outside withStoreLock. → number expired.
 */
export async function expireStaleOffers(now) {
  const [bookings, visits] = await Promise.all([readCollection('bookings'), readCollection('visits')])
  const due = [...bookings.filter((b) => offerDue(b.timeOffer, now)).map((row) => ({ kind: 'booking', row })), ...visits.filter((v) => offerDue(v.timeOffer, now)).map((row) => ({ kind: 'visit', row }))]
  if (!due.length) return 0
  let n = 0
  await withStoreLock(async () => {
    for (const { kind, row } of due) {
      const fresh = (await readCollection(kind === 'booking' ? 'bookings' : 'visits')).find((x) => x.id === row.id)
      if (!fresh || !offerDue(fresh.timeOffer, now) || fresh.status !== AWAITING_PATIENT) continue
      await expireOne(kind, fresh, fresh.timeOffer.deadline)
      n++
    }
  })
  return n
}


// ── dialog reads (POST … { check: true }) ─────────────────────────────────────────────────────────────────────────
/** Names of practitioners for the options list (no contacts). */
const pracNames = (pracs, ids) => Object.fromEntries(pracs.filter((p) => ids.includes(p.id)).map((p) => [p.id, { name: p.name, nameEn: p.nameEn ?? null, sex: p.sex ?? 'm' }]))

/**
 * Booking dialog facts: money (paid online? amount, method), block ('soon' | 'sent' | null), minutesToStart, deadline
 * if sent now, earliest suggestable start (now + 2 h), the patient's channels and the open offer (Cancel now).
 */
export async function offerBookingCheck(s, b, { now }) {
  const patient = await patientOf(b.patientId)
  return {
    money: await moneyOf('booking', b), block: suggestBlock(b, now), minutesToStart: minutesToStart(b, now), deadline: offerDeadline(startOf(b), now),
    earliest: riyadhIso(offerEarliestMs(startOf(b), now)), channels: patientChannels(patient), offer: b.timeOffer ?? null,
  }
}

/** Visit dialog facts: + options (≤ 4, best first, today and the next 2 days) and which start checked. */
export async function offerVisitCheck(v, { now }) {
  const ctx = await visitOptionCtx(now)
  const today = String(now).slice(0, 10)
  const block = suggestBlock(v, now)
  const options = block ? [] : visitOptions(v, { ...ctx, dates: [today, addDays(today, 1), addDays(today, 2)] })
  const patient = await patientOf(v.patientId)
  const ids = [...new Set([...options.map((o) => o.practitionerId), v.practitionerId].filter(Boolean))]
  return {
    money: await moneyOf('visit', v), block, minutesToStart: minutesToStart(v, now), deadline: offerDeadline(startOf(v), now),
    options, checked: defaultChecked(options), practitioners: pracNames(ctx.practitioners, ids), channels: patientChannels(patient), offer: v.timeOffer ?? null,
  }
}
