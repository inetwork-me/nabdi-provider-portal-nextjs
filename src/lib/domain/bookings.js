import { DEFAULT_RATES, breakdown } from './commission'
import { withinPlanRange } from './pricing'
import { canMarkNoShow, replySecondsLeft, replyState } from './timers'
import { riyadhIso } from './pause'
import { riyadhDate } from './settlement'
import { withBookingHolds } from './offer-holds'

/**
 * Bookings, requests and cases (Wave 2, docs/WAVE2_MAP.md §2, §5, §9.3). Pure: every clock rule takes `now`
 * (ms | ISO) — on the server pass nowFor(settings) (src/lib/server/clock.js), on the client useDemoNow().
 * Labels live in messages/<locale>/bookings.json (`status.*`, `channel.*`); this file only holds keys and tones.
 */
const MIN = 60 * 1000
const ms = (t) => (typeof t === 'number' ? t : t instanceof Date ? t.getTime() : new Date(t).getTime())

export const REQUEST_STATUSES = ['awaiting-reply', 'accepted', 'declined', 'expired']
export const BOOKING_STATUSES = ['confirmed', 'waiting', 'in-session', 'done', 'no-show', 'cancelled', 'rescheduled', 'awaiting-patient']
export const CASE_STATUSES = ['draft', 'sent', 'paid']
/** 'void' = a pending code cancelled because the plan changed (case-save / case-edit); the case gets a new one. */
export const PAYMENT_STATUSES = ['pending', 'paid', 'expired', 'void']
export const PAYMENT_METHODS = ['mada', 'card', 'applepay', 'tamara', 'cash']
export const DECLINE_REASONS = ['no-slot', 'doctor-leave', 'not-offered', 'other']
export const SEND_CHANNEL_KEYS = ['sms', 'whatsapp', 'email', 'app']
/** Booking states that still hold the slot (count in the calendar, block a new booking). */
// v1.3: 'awaiting-patient' (a time offer is open) keeps its original slot held.
export const ACTIVE_STATUSES = ['confirmed', 'rescheduled', 'waiting', 'in-session', 'done', 'awaiting-patient']

/**
 * The badge a row shows (List «الحالة», Detail status row): bookings map in-session / done to «حضر»; an
 * awaiting request shows «بانتظار ردك». Keys = messages `bookings.status.<key>`, tones = STATUS_BADGE.
 */
export function listBadgeStatus(row) {
  if (!row) return null
  switch (row.status) {
    case 'in-session':
    case 'done':
      return 'checked-in'
    case 'awaiting-patient':
      return 'patient-reply' // v1.3 «بانتظار رد المريض»
    case 'awaiting-reply':
    case 'confirmed':
    case 'waiting':
    case 'no-show':
    case 'cancelled':
    case 'rescheduled':
      return row.status
    default:
      return null // accepted / declined / expired requests are not listed
  }
}

/** Badge props (`<Badge variant tone>`) per list status (map §2.2). */
export const STATUS_BADGE = {
  confirmed: { variant: 'primary', tone: 'soft' },
  'checked-in': { variant: 'success', tone: 'soft' },
  waiting: { variant: 'info', tone: 'soft' },
  'no-show': { variant: 'destructive', tone: 'soft' },
  cancelled: { variant: 'secondary', tone: 'soft' }, // muted
  rescheduled: { variant: 'warning', tone: 'soft' },
  'awaiting-reply': { variant: 'warning', tone: 'soft' },
  'patient-reply': { variant: 'info', tone: 'soft', icon: 'timer-1' }, // v1.3
}

/** Case status badges (Case draft 37:18044 «مسودة» secondary · sent «بانتظار موافقة المريض» warning · paid success). */
export const CASE_BADGE = {
  draft: { variant: 'secondary', tone: 'soft' },
  sent: { variant: 'warning', tone: 'soft' },
  paid: { variant: 'success', tone: 'soft' },
}

/** Channel badges (Check-ins board, Detail status row): Nabdi outline · Online info · Walk-in secondary. */
export const CHANNEL_BADGE = {
  nabdi: { variant: 'outline', tone: 'soft' },
  online: { variant: 'info', tone: 'soft' },
  walkin: { variant: 'secondary', tone: 'soft' },
}

/**
 * The calendar block key (booking-calendar/shared.js BOOKING_STATUS): confirmed · checked-in · waiting · awaiting ·
 * no-show. Cancelled bookings and replied requests are not drawn (null).
 */
export function calendarStatus(row) {
  switch (row?.status) {
    case 'awaiting-reply':
      return 'awaiting'
    case 'awaiting-patient':
      return 'patient-reply'
    case 'in-session':
    case 'done':
      return 'checked-in'
    case 'waiting':
    case 'no-show':
      return row.status
    case 'confirmed':
    case 'rescheduled':
      return 'confirmed'
    default:
      return null
  }
}

/** Riyadh calendar day of an ISO datetime ('2026-12-13'). */
export const dayOf = (iso) => riyadhDate(typeof iso === 'string' ? iso : riyadhIso(ms(iso)))
/** '2026-12-13' + '14:00' → '2026-12-13T14:00:00+03:00'. */
export const atRiyadh = (date, hhmm) => `${date}T${hhmm.length === 5 ? hhmm : hhmm.padStart(5, '0')}:00+03:00`
/** Minutes after midnight (Riyadh) of an ISO datetime: '…T10:30:00+03:00' → 630. */
export const minuteOfDay = (iso) => {
  const t = riyadhIso(ms(iso)).slice(11, 16).split(':').map(Number)
  return t[0] * 60 + t[1]
}
/** End of a booking (ms). */
export const endsAt = (b) => ms(b.startsAt) + (b.durationMin ?? 30) * MIN

/**
 * Today's check-ins board column (map §2.4): 'expected' (booked today, not here yet) · 'waiting' · 'in-session';
 * null = not on the board (done, no-show, cancelled, another day).
 */
export function boardColumn(booking, now) {
  if (!booking || dayOf(booking.startsAt) !== dayOf(now)) return null
  if (booking.status === 'waiting') return 'waiting'
  if (booking.status === 'in-session') return 'in-session'
  if ((booking.status === 'confirmed' || booking.status === 'rescheduled') && !booking.checkedInAt) return 'expected'
  return null
}

/** «متأخر 20 دقيقة»: whole minutes past the slot for a patient not here yet (0 when not late). */
export function lateMinutes(booking, now) {
  if (booking.checkedInAt || !['confirmed', 'rescheduled'].includes(booking.status)) return 0
  return Math.max(0, Math.floor((ms(now) - ms(booking.startsAt)) / MIN))
}

/** «بعد 20 دقيقة»: minutes until the slot when it starts within `withinMin` (default 30, map §5.1 UNSURE); else null. */
export function soonMinutes(booking, now, withinMin = 30) {
  if (booking.checkedInAt || !['confirmed', 'rescheduled'].includes(booking.status)) return null
  const m = Math.ceil((ms(booking.startsAt) - ms(now)) / MIN)
  return m > 0 && m <= withinMin ? m : null
}

/** «تنتظر من 25 دقيقة»: minutes since check-in, for a waiting patient (0 otherwise). */
export function waitingMinutes(booking, now) {
  if (booking.status !== 'waiting' || !booking.checkedInAt) return 0
  return Math.max(0, Math.floor((ms(now) - ms(booking.checkedInAt)) / MIN))
}

/** «من 8 دقائق»: minutes with the doctor (in-session). */
export function sessionMinutes(booking, now) {
  if (booking.status !== 'in-session' || !booking.sessionStartedAt) return 0
  return Math.max(0, Math.floor((ms(now) - ms(booking.sessionStartedAt)) / MIN))
}

/** Wait chip tone: warning from 20 min (map §2.4, UNSURE threshold), info under. */
export const WAIT_WARN_MIN = 20
export const waitTone = (minutes) => (minutes >= WAIT_WARN_MIN ? 'warning' : 'info')

/** No-show only 15 min after the slot, for a patient who never checked in. */
export const noShowAllowed = (booking, now) => ['confirmed', 'rescheduled'].includes(booking.status) && canMarkNoShow(booking, now)

/** Dispute window after a no-show (48 h). */
export const DISPUTE_HOURS = 48
export const disputeUntil = (now) => riyadhIso(ms(now) + DISPUTE_HOURS * 60 * MIN)

/** Request countdown: seconds left + 'open' | 'expired' (15-min window, timers.js). */
export const requestClock = (request, now) => ({ secondsLeft: replySecondsLeft(request.createdAt, now), state: replyState(request.createdAt, now) })

/** Line subtotal in halalas. */
export const lineTotal = (line) => Math.round(Number(line.qty) * Number(line.priceHalalas))

/** A plan line is valid: whole sessions ≥ 1 and the price inside its approved range (min/max halalas). */
export function withinLineRange(line) {
  const qtyOk = Number.isInteger(line.qty) && line.qty >= 1 && line.qty <= 99
  const priceOk = Number.isInteger(line.priceHalalas) && withinPlanRange(line.priceHalalas, { min: line.minHalalas, max: line.maxHalalas })
  return qtyOk && priceOk
}

/**
 * Plan money (Case «وش بيوصلك», Send dialog, Pay page): the plan is paid as one amount, so the commission and fee
 * are taken on the total (commission.breakdown). payment 'online' (QR / app) → 2.5% fee; 'clinic' (cash) → fee 0,
 * commission billed monthly. v1.1 (15% VAT on the commission and the fee): 2,590.00 online → earn 2,217.69; cash →
 * earn 2,292.15. Returns { gross, count (sessions & services), lines: [subtotal…], net, vat, commission, commissionVat,
 * commissionWithVat, paymentFee, paymentFeeVat, paymentFeeWithVat, billedMonthly, earn }.
 */
export function planTotals(lines = [], { channel = 'nabdi', payment = 'online', rates = DEFAULT_RATES } = {}) {
  const subtotals = lines.map(lineTotal)
  const gross = subtotals.reduce((s, x) => s + x, 0)
  const count = lines.reduce((s, l) => s + (Number(l.qty) || 0), 0)
  return { ...breakdown(gross, { channel, payment, rates }), count, lines: subtotals }
}

/** One booking activity / case timeline entry. */
export const activity = (type, at, by = null, extra = {}) => ({ at, type, by, ...extra })

/** The channels that are on, in the drawn order (app first): { app:true, sms:true, … } → ['app','sms','whatsapp']. */
export const CHANNEL_ORDER = ['app', 'sms', 'whatsapp', 'email']
export const checkedChannels = (channels = {}) => CHANNEL_ORDER.filter((k) => channels[k])

/** Keep only channels the patient has a contact for (SendToPatient disables the others). */
export const allowedChannels = (wanted = [], patientChannels = {}) => wanted.filter((k) => SEND_CHANNEL_KEYS.includes(k) && patientChannels[k])

/** Slot overlap check (ms ranges). */
export const overlaps = (aStart, aMin, bStart, bMin) => ms(aStart) < ms(bStart) + bMin * MIN && ms(bStart) < ms(aStart) + aMin * MIN

/** True when a doctor already has an active booking (or awaiting request) overlapping the slot. */
export function slotTaken(rows, { doctorId, startsAt, durationMin = 30, ignoreId = null }) {
  return withBookingHolds(rows).some(
    (r) => r.id !== ignoreId && r.doctorId === doctorId && (ACTIVE_STATUSES.includes(r.status) || r.status === 'awaiting-reply') &&
      overlaps(r.startsAt, r.durationMin ?? 30, startsAt, durationMin),
  )
}
