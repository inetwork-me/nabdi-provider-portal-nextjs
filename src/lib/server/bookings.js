import 'server-only'
import { readCollection, updateCollection, withStoreLock } from './store'
import { nowFor } from './clock'
import {
  ACTIVE_STATUSES, boardColumn, dayOf, lateMinutes, planTotals, requestClock, sessionMinutes, slotTaken, soonMinutes, waitingMinutes,
} from '@/lib/domain/bookings'
import { replyState, paymentCodeExpiry, paymentCodeExpired, replyDeadline } from '@/lib/domain/timers'
import { riyadhIso } from '@/lib/domain/pause'
import { weekStart } from '@/lib/domain/settlement'
import { addDays, parseISO } from '@/lib/dates'

/**
 * Server read helpers for Bookings + Cases + Pay at clinic (Wave 2). Server pages call these with the session from
 * getSession(); they scope by branch (the working branch, or every branch with «كل الفروع»), join patient / doctor /
 * clinic / service names and add the clock-derived fields computed at `now` = nowFor(settings).
 *
 * Privacy (brief §7.10): patients never carry a phone or e-mail. `patient` objects returned here hold the channel
 * mask; `phoneMasked` is included ONLY where `withPhone: true` (Booking detail). Cases never get it.
 *
 * Do not call these inside withStoreLock (expireStaleRequests takes the lock itself).
 */

/** Branch ids the session can see: the working branch, or all of the user's branches with «كل الفروع». */
export const scopeIds = (s) => (s.allBranches ? s.branches.map((b) => b.id) : [s.branch?.id].filter(Boolean))
const inScope = (s) => {
  const ids = new Set(scopeIds(s))
  return (r) => ids.has(r.branchId)
}

/** The server's demo "now" for this session (ISO +03:00). Pass it to the client as `serverNow` for useDemoNow(). */
export const nowOf = (s) => nowFor(s.settings)

/**
 * Lazy expiry (no job): awaiting requests past their 15-min window become 'expired' (offered to another provider).
 * Writes only when something is stale, so with the fixed demo clock it never writes. Returns the number expired.
 */
export async function expireStaleRequests(now) {
  const rows = await readCollection('requests')
  if (!rows.some((r) => r.status === 'awaiting-reply' && replyState(r.createdAt, now) === 'expired')) return 0
  let n = 0
  await withStoreLock(() =>
    updateCollection('requests', (all) =>
      all.map((r) => {
        if (r.status !== 'awaiting-reply' || replyState(r.createdAt, now) !== 'expired') return r
        n++
        return { ...r, status: 'expired', repliedAt: riyadhIso(replyDeadline(r.createdAt)), repliedBy: null }
      }),
    ),
  )
  return n
}

// ── joins
const pub = (p, withPhone) => {
  if (!p) return null
  const { phoneMasked, nabdiCode, ...rest } = p // nabdiCode is the patient's own code: never sent to the browser
  void nabdiCode
  return withPhone ? { ...rest, phoneMasked } : rest
}
const doctorOf = (u) => (u ? { id: u.id, name: u.name, initials: u.initials, clinicId: u.clinicId ?? null, room: u.room ?? null } : null)
const clinicOf = (c) => (c ? { id: c.id, name: c.name, specialty: c.specialty, location: c.location ?? null } : null)

async function lookups() {
  const [patients, users, clinics, services] = await Promise.all([
    readCollection('patients'), readCollection('users'), readCollection('clinics'), readCollection('services'),
  ])
  const by = (rows) => new Map(rows.map((r) => [r.id, r]))
  return { patients: by(patients), users: by(users), clinics: by(clinics), services: by(services) }
}
function joiner(L, { withPhone = false } = {}) {
  return (r) => ({
    ...r,
    patient: pub(L.patients.get(r.patientId), withPhone),
    doctor: doctorOf(L.users.get(r.doctorId)),
    clinic: clinicOf(L.clinics.get(r.clinicId)),
  })
}
/**
 * Strip the check-in code (the patient's; the Check-in dialog asks for it). Outside production the rows carry it
 * as `demoCode` so a dialog opened from a card can prefill it for the demo (map §3.1 UNSURE).
 */
const DEV = process.env.NODE_ENV !== 'production'
const noCode = ({ checkInCode, ...r }) => (DEV && checkInCode ? { ...r, demoCode: checkInCode } : r)

/** patientsById(ids?) → Map(id → patient without contacts). */
export async function patientsById(ids) {
  const rows = await readCollection('patients')
  const want = ids ? new Set(ids) : null
  return new Map(rows.filter((p) => !want || want.has(p.id)).map((p) => [p.id, pub(p, false)]))
}

// ── Requests (tab 1)
/**
 * requestsFor(session, { status = 'awaiting-reply' }) → [{ …request, patient, doctor, clinic, secondsLeft, deadline }],
 * least time left first (map §2.1). Expires stale ones first.
 */
export async function requestsFor(s, { status = 'awaiting-reply' } = {}) {
  const now = nowOf(s)
  await expireStaleRequests(now)
  const [rows, L] = await Promise.all([readCollection('requests'), lookups()])
  const join = joiner(L)
  return rows
    .filter(inScope(s))
    .filter((r) => !status || r.status === status)
    .map((r) => ({ ...noCode(join(r)), secondsLeft: requestClock(r, now).secondsLeft, deadline: riyadhIso(replyDeadline(r.createdAt)) }))
    .sort((a, b) => a.secondsLeft - b.secondsLeft)
}

/**
 * KPI row of New requests: awaiting + nextExpirySec from data; the rest from settings.bookingStats (seeded, the
 * history isn't seeded) plus the replies made since bookingStats.asOf (accept → acceptedToday+1, decline →
 * declinedWeek+1). → { awaiting, nextExpiryMin, acceptancePct, acceptanceDeltaPct, avgReplyMin, acceptedToday,
 * receivedToday, declinedWeek, declinedFewerThanLastWeek }
 */
export async function requestStats(s) {
  const now = nowOf(s)
  const awaiting = await requestsFor(s)
  const all = (await readCollection('requests')).filter(inScope(s))
  const st = s.settings.bookingStats ?? {}
  const since = (r) => r.repliedAt && r.repliedBy && Date.parse(r.repliedAt) >= Date.parse(st.asOf ?? now)
  const acceptedLive = all.filter((r) => r.status === 'accepted' && since(r)).length
  const declinedLive = all.filter((r) => r.status === 'declined' && since(r)).length
  const declinedWeek = (st.declinedWeek ?? 0) + declinedLive
  return {
    awaiting: awaiting.length,
    nextExpirySec: awaiting[0]?.secondsLeft ?? null,
    nextExpiryMin: awaiting.length ? Math.floor(awaiting[0].secondsLeft / 60) : null,
    acceptancePct: st.acceptancePct ?? null,
    acceptanceDeltaPct: st.acceptanceDeltaPct ?? null,
    avgReplyMin: st.avgReplyMin ?? null,
    acceptedToday: (st.acceptedToday ?? 0) + acceptedLive,
    receivedToday: st.receivedToday ?? null,
    declinedWeek,
    declinedFewerThanLastWeek: Math.max(0, (st.declinedLastWeek ?? declinedWeek) - declinedWeek),
  }
}

// ── Bookings
/**
 * bookingsFor(session, { from, to, doctorId, clinicId, status, channel, includeCancelled = true }) → joined bookings
 * sorted by start. from / to: 'YYYY-MM-DD' (Riyadh days, inclusive). status / channel: a value or an array.
 * Each row: { …booking (no checkInCode), patient, doctor, clinic }.
 */
export async function bookingsFor(s, { from, to, doctorId, clinicId, status, channel, includeCancelled = true } = {}) {
  const [rows, L] = await Promise.all([readCollection('bookings'), lookups()])
  const anyOf = (v) => (v == null ? null : new Set([].concat(v)))
  const st = anyOf(status)
  const ch = anyOf(channel)
  const join = joiner(L)
  return rows
    .filter(inScope(s))
    .filter((b) => {
      const d = dayOf(b.startsAt)
      if (from && d < from) return false
      if (to && d > to) return false
      if (doctorId && b.doctorId !== doctorId) return false
      if (clinicId && b.clinicId !== clinicId) return false
      if (st && !st.has(b.status)) return false
      if (ch && !ch.has(b.channel)) return false
      if (!includeCancelled && b.status === 'cancelled') return false
      return true
    })
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .map((b) => noCode(join(b)))
}

/**
 * Today's check-ins (tab 4): { now, date, bookings, board: { expected, waiting, inSession }, kpis }.
 * Board cards carry lateMin / soonMin / waitingMin / sessionMin / canNoShow (computed at `now`; the client
 * re-derives them with useDemoNow + the domain helpers to make them move).
 * kpis: { expected, nabdi, checkedIn, checkedInPct, avgWaitMin, avgWaitYesterdayMin, noShows }.
 */
export async function todayFor(s) {
  const now = nowOf(s)
  const date = dayOf(now)
  const yesterday = addDays(date, -1)
  const [today, prev] = await Promise.all([bookingsFor(s, { from: date, to: date }), bookingsFor(s, { from: yesterday, to: yesterday })])
  const card = (b) => ({
    ...b,
    lateMin: lateMinutes(b, now),
    soonMin: soonMinutes(b, now),
    waitingMin: waitingMinutes(b, now),
    sessionMin: sessionMinutes(b, now),
    canNoShow: ['confirmed', 'rescheduled'].includes(b.status) && !b.checkedInAt && Date.parse(now) >= Date.parse(b.startsAt) + 15 * 60000,
  })
  const board = { expected: [], waiting: [], inSession: [] }
  for (const b of today) {
    const col = boardColumn(b, now)
    if (col === 'expected') board.expected.push(card(b))
    else if (col === 'waiting') board.waiting.push(card(b))
    else if (col === 'in-session') board.inSession.push(card(b))
  }
  board.waiting.sort((a, b) => a.checkedInAt.localeCompare(b.checkedInAt))
  const avgWait = (rows) => {
    const w = rows.filter((b) => b.checkedInAt && b.sessionStartedAt)
    return w.length ? Math.round(w.reduce((x, b) => x + (Date.parse(b.sessionStartedAt) - Date.parse(b.checkedInAt)) / 60000, 0) / w.length) : null
  }
  const counted = today.filter((b) => b.status !== 'cancelled')
  const checkedIn = counted.filter((b) => b.checkedInAt).length
  return {
    now,
    date,
    bookings: today,
    board,
    kpis: {
      expected: counted.length,
      nabdi: counted.filter((b) => b.channel === 'nabdi').length,
      checkedIn,
      checkedInPct: counted.length ? Math.round((checkedIn / counted.length) * 100) : 0,
      avgWaitMin: avgWait(counted),
      avgWaitYesterdayMin: avgWait(prev),
      noShows: counted.filter((b) => b.status === 'no-show').length,
    },
  }
}

/** bookingById(session, id) → { …booking (demoCode in dev), patient (with phoneMasked), doctor, clinic, service, case } | null. */
export async function bookingById(s, id) {
  const [rows, L, cases] = await Promise.all([readCollection('bookings'), lookups(), readCollection('cases')])
  const b = rows.find((r) => r.id === id)
  if (!b || !inScope(s)(b)) return null
  const c = b.caseId ? cases.find((x) => x.id === b.caseId) : null
  return {
    ...noCode(joiner(L, { withPhone: true })(b)),
    service: L.services.get(b.serviceId) ?? null,
    case: c ? { id: c.id, status: c.status } : null,
  }
}

/** requestById(session, id) → joined request | null (for a Decline dialog title, notifications deep links). */
export async function requestById(s, id) {
  const [rows, L] = await Promise.all([readCollection('requests'), lookups()])
  const r = rows.find((x) => x.id === id)
  return r && inScope(s)(r) ? noCode(joiner(L)(r)) : null
}

// ── Calendar helpers
/** breaksFor(session, { from, to, doctorId }) → [{ id, doctorId, startsAt, durationMin }] (Day view «استراحة»). */
export async function breaksFor(s, { from, to, doctorId } = {}) {
  const rows = await readCollection('breaks')
  return rows.filter(inScope(s)).filter((b) => {
    const d = dayOf(b.startsAt)
    return (!from || d >= from) && (!to || d <= to) && (!doctorId || b.doctorId === doctorId)
  })
}

/** doctorsFor(session, { clinicId }) → active doctors of the branch(es): [{ id, name, initials, clinicId, room, clinic }]. */
export async function doctorsFor(s, { clinicId } = {}) {
  const [users, clinics] = await Promise.all([readCollection('users'), readCollection('clinics')])
  const ids = new Set(scopeIds(s))
  const cl = new Map(clinics.map((c) => [c.id, c]))
  return users
    .filter((u) => u.role === 'doctor' && u.status === 'active')
    .filter((u) => u.branchIds === 'all' || u.branchIds.some((b) => ids.has(b)))
    .filter((u) => !clinicId || u.clinicId === clinicId)
    .map((u) => ({ ...doctorOf(u), clinic: clinicOf(cl.get(u.clinicId)) }))
}

/** servicesFor(session, { clinicId, q }) → approved catalog rows (Add-service dialog, New booking step 2). q matches the name or group, AR or EN («علاج طبيعي» → the 3 physio rows). */
export async function servicesFor(s, { clinicId, q } = {}) {
  const rows = await readCollection('services')
  const needle = q?.trim().toLowerCase()
  return rows
    .filter(inScope(s))
    .filter((x) => x.approved !== false && (!clinicId || x.clinicId === clinicId))
    .filter((x) => !needle || [x.name, x.group].some((t) => t && (t.ar.includes(q.trim()) || t.en.toLowerCase().includes(needle))))
}

/** Slot template of the drawn TimeSlotPicker (New booking 29:9824): mornings 9:00–11:30, evenings 4:00–6:30 PM. */
export const SLOT_TIMES = {
  morning: ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30'],
  evening: ['16:00', '16:30', '17:00', '17:30', '18:00', '18:30'],
}
/** Fridays are closed at this demo branch (closedWeekdays [5]). */
export const CLOSED_WEEKDAYS = [5]
export const isClosedDay = (date) => CLOSED_WEEKDAYS.includes(parseISO(date).getUTCDay())

/**
 * slotsFor(session, { doctorId, date, durationMin = 30, ignoreId }) → { date, closed, morning: [{ time, startsAt,
 * disabled, reason: 'booked'|'past'|null }], evening: […] }. Booked = an active booking or awaiting request of the
 * doctor overlaps (ignoreId = the booking being rescheduled).
 */
export async function slotsFor(s, { doctorId, date, durationMin = 30, ignoreId = null }) {
  const now = nowOf(s)
  const [bookings, requests] = await Promise.all([readCollection('bookings'), readCollection('requests')])
  const rows = [...bookings, ...requests]
  const closed = isClosedDay(date)
  const mk = (time) => {
    const startsAt = `${date}T${time}:00+03:00`
    const past = Date.parse(startsAt) <= Date.parse(now)
    const booked = slotTaken(rows, { doctorId, startsAt, durationMin, ignoreId })
    return { time, startsAt, disabled: closed || past || booked, reason: booked ? 'booked' : past ? 'past' : null }
  }
  return { date, closed, morning: SLOT_TIMES.morning.map(mk), evening: SLOT_TIMES.evening.map(mk) }
}

/** The 7 days (Sunday first) of the week containing `date`. */
export const weekOf = (date) => Array.from({ length: 7 }, (_, i) => addDays(weekStart(date), i))

/**
 * monthCounts(session, { from, to }) → { 'YYYY-MM-DD': { bookings, awaiting } } for the Month view: bookings that
 * hold a slot (cancelled excluded) + awaiting requests on that day.
 */
export async function monthCounts(s, { from, to }) {
  const [bookings, requests] = await Promise.all([readCollection('bookings'), readCollection('requests')])
  const out = {}
  const bump = (d, k) => {
    if (d < from || d > to) return
    out[d] ??= { bookings: 0, awaiting: 0 }
    out[d][k]++
  }
  for (const b of bookings.filter(inScope(s))) if (ACTIVE_STATUSES.includes(b.status) || b.status === 'no-show') bump(dayOf(b.startsAt), 'bookings')
  for (const r of requests.filter(inScope(s))) if (r.status === 'awaiting-reply') bump(dayOf(r.startsAt), 'awaiting')
  return out
}

// ── Cases + Pay
/**
 * caseById(session, id) → { …case, patient (NO phoneMasked), doctor, clinic, booking: { id, status, channel, payment,
 * startsAt }, totals: { online, clinic } (planTotals), payment (the case's payment row or null) } | null.
 * notes.complaint / diagnosis are strings (typed) or { ar, en } (seeded): render with pick(text, locale).
 */
export async function caseById(s, id) {
  const [cases, bookings, payments, L] = await Promise.all([readCollection('cases'), readCollection('bookings'), readCollection('payments'), lookups()])
  const c = cases.find((x) => x.id === id)
  if (!c || !inScope(s)(c)) return null
  const b = bookings.find((x) => x.id === c.bookingId)
  const channel = b?.channel ?? 'nabdi'
  return {
    ...joiner(L, { withPhone: false })(c),
    booking: b ? { id: b.id, status: b.status, channel: b.channel, payment: b.payment, startsAt: b.startsAt } : null,
    totals: { online: planTotals(c.lines, { channel, payment: 'online' }), clinic: planTotals(c.lines, { channel, payment: 'clinic' }) },
    payment: payments.find((p) => p.id === c.paymentId) ?? null,
  }
}

/**
 * payFor(session, caseId) → { case (caseById), payment, now, expiresAt, expired, secondsLeft } | null.
 * payment = the case's pending (or paid) payment row; null when none was issued yet (the page then calls
 * POST pay-code-new). expired / secondsLeft are computed at the server's now (fixed clock → never expires by itself;
 * the client countdown uses useDemoNow + paymentCodeExpiry).
 */
export async function payFor(s, caseId) {
  const c = await caseById(s, caseId)
  if (!c) return null
  const now = nowOf(s)
  const p = c.payment
  const issuedAt = p?.code?.issuedAt
  return {
    case: c,
    payment: p,
    now,
    expiresAt: issuedAt ? riyadhIso(paymentCodeExpiry(issuedAt)) : null,
    expired: p?.status === 'pending' && issuedAt ? paymentCodeExpired(issuedAt, now) : false,
    secondsLeft: issuedAt ? Math.max(0, Math.round((paymentCodeExpiry(issuedAt) - Date.parse(now)) / 1000)) : null,
  }
}

/** Staff of the branch who may record a cash payment (Record cash «استلمه» select): pay-at-clinic roles. */
export async function cashReceiversFor(s) {
  const users = await readCollection('users')
  const ids = new Set(scopeIds(s))
  return users
    .filter((u) => ['admin', 'receptionist', 'accountant'].includes(u.role) && u.status === 'active')
    .filter((u) => u.branchIds === 'all' || u.branchIds.some((b) => ids.has(b)))
    .map((u) => ({ id: u.id, name: u.name, initials: u.initials, role: u.role }))
}
