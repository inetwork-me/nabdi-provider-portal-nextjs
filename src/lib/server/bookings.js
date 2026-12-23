import 'server-only'
import { readCollection, updateCollection, withStoreLock } from './store'
import { nowFor } from './clock'
import { contractRates } from './contract'
import {
  ACTIVE_STATUSES, boardColumn, dayOf, lateMinutes, listBadgeStatus, planTotals, requestClock, sessionMinutes, slotTaken, soonMinutes, waitingMinutes,
} from '@/lib/domain/bookings'
import { replyState, paymentCodeExpiry, paymentCodeExpired, replyDeadline } from '@/lib/domain/timers'
import { riyadhIso } from '@/lib/domain/pause'
import { weekStart } from '@/lib/domain/settlement'
import { dayPlan, gridFor, weekdayOf } from '@/lib/domain/availability'
import { isBookable, serviceBranchIds } from '@/lib/domain/services'
import { addDays } from '@/lib/dates'
import { breaksFromSchedule, ctxFor, readScheduleSets } from './schedule'
import { getLocale } from 'next-intl/server'
import { redirect } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'
import { isDemo } from '@/lib/demo'

/**
 * Server read helpers for Bookings + Cases + Pay at clinic (Wave 2). Server pages call these with the session from
 * getSession(); they scope by branch (the working branch, or every branch with «كل الفروع»), join patient / doctor /
 * clinic / service names and add the clock-derived fields computed at `now` = nowFor(settings).
 *
 * Privacy (brief §7.10): patients never carry a phone or e-mail. `patient` objects returned here hold the channel
 * mask; `phoneMasked` is included ONLY where `withPhone: true` (Booking detail). Cases never get it.
 *
 * Do not call these inside withStoreLock (expireStaleRequests takes the lock itself).
 *
 * Module guard (Wave 2 review B1): every exported read helper that takes a session first calls requireBookings(s),
 * which redirects to the Dashboard (same as the layout's ModuleGate) BEFORE any store read when the session can't
 * open Bookings (s.hiddenModules includes 'bookings', or no role). The layout gate alone is not enough: with
 * cacheComponents the page segment streams its Suspense content in parallel with the layout. So correctness never
 * depends on ModuleGate.
 *
 * Wave 2 review additions (backward compatible; old helpers keep their names and shapes):
 *   - bookingsPage(s, { from, to, q, status, channel, clinicId, doctorId, sort, page, perPage }) → server-side List
 *   - todayFor(s) rows are slim (only what the board / KPIs / dialogs read; patient = { id, name, initials, sex })
 *   - slotsForDays(s, { doctorId, dates, durationMin, ignoreId }) → many days from ONE read of the store
 *   - offeredSlot(rows, now, { doctorId, startsAt, durationMin, ignoreId }) → the slot the grid offers, for actions
 *   - patientsById(ids, s?) → pass the session to get the module guard
 */

/** Refusal of the bookings read helpers: thrown (as a Next redirect) to the Dashboard of the request's locale. */
export async function refuseToDashboard() {
  await refuseTo('/')
}
/** Redirect (thrown) to `href` in the request's locale (Wave 3 review S1: a Schedule tab the role can't open → Leave). */
export async function refuseTo(href) {
  let locale = routing.defaultLocale
  try {
    locale = await getLocale()
  } catch {
    /* outside a request scope (tests): default locale */
  }
  redirect({ href, locale })
}

/** True when the session may read Bookings data (module visible for its role + branch). */
export const canReadBookings = (s) => Boolean(s && s.role && !(s.hiddenModules ?? []).includes('bookings'))

/** Guard of every bookings read helper: call before reading anything. */
export async function requireBookings(s) {
  if (!canReadBookings(s)) await refuseToDashboard()
}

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
const DEV = isDemo()
const noCode = ({ checkInCode, ...r }) => (DEV && checkInCode ? { ...r, demoCode: checkInCode } : r)

/** patientsById(ids?, s?) → Map(id → patient without contacts). Pass the session to apply the module guard. */
export async function patientsById(ids, s) {
  if (s !== undefined) await requireBookings(s)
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
  await requireBookings(s)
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
 * receivedToday, declinedWeek, declinedFewerThanLastWeek, noData }
 *
 * Wave 7 review m2 (lead decision): settings.bookingStats is the main branch's (Al Aziziyah) stored history. A scope
 * that includes the main branch reads it; answered requests of the other in-scope branches are added to the counts and
 * blended into the rate / reply time (stored side weighted by its receivedToday). A scope without the main branch gets
 * numbers from its own requests only (branchStats); none in the last 30 days → rate / average reply null (UI «—»),
 * noData true.
 */
export async function requestStats(s) {
  await requireBookings(s)
  const now = nowOf(s)
  const awaiting = await requestsFor(s)
  const all = (await readCollection('requests')).filter(inScope(s))
  const mainId = (await readCollection('branches')).find((b) => b.main)?.id
  const head = { awaiting: awaiting.length, ...nextExpiry(awaiting) }
  if (!mainId || !scopeIds(s).includes(mainId)) return { ...head, ...branchStats(all, now) }
  // The scope holds the main branch: its stored history (settings.bookingStats) + its replies since asOf, combined
  // with whatever the other in-scope branches have answered.
  const st = s.settings.bookingStats ?? {}
  const main = all.filter((r) => r.branchId === mainId)
  const since = (r) => r.repliedAt && r.repliedBy && Date.parse(r.repliedAt) >= Date.parse(st.asOf ?? now)
  const acceptedLive = main.filter((r) => r.status === 'accepted' && since(r)).length
  const declinedLive = main.filter((r) => r.status === 'declined' && since(r)).length
  const o = scopeCounts(all.filter((r) => r.branchId !== mainId), now)
  const w = st.receivedToday ?? 0 // the stored history's only sample size: weight of its rate / reply time
  const blend = (stored, sum, n) => (stored == null ? (n ? sum / n : null) : n ? (stored * w + sum) / (w + n) : stored)
  const pct = blend(st.acceptancePct, 100 * o.accepted, o.decided)
  const avg = blend(st.avgReplyMin, o.replySum, o.replyN)
  const declinedWeek = (st.declinedWeek ?? 0) + declinedLive + o.declinedWeek
  return {
    ...head,
    noData: false,
    acceptancePct: pct == null ? null : Math.round(pct),
    acceptanceDeltaPct: o.decided ? null : (st.acceptanceDeltaPct ?? null),
    avgReplyMin: avg == null ? null : Math.max(1, Math.round(avg)),
    acceptedToday: (st.acceptedToday ?? 0) + acceptedLive + o.acceptedToday,
    receivedToday: st.receivedToday == null ? null : st.receivedToday + o.receivedToday,
    declinedWeek,
    declinedFewerThanLastWeek: Math.max(0, (st.declinedLastWeek ?? declinedWeek) + o.declinedLastWeek - declinedWeek),
  }
}
const nextExpiry = (awaiting) => ({
  nextExpirySec: awaiting[0]?.secondsLeft ?? null,
  nextExpiryMin: awaiting.length ? Math.floor(awaiting[0].secondsLeft / 60) : null,
})
const DAY_MS = 86_400_000
const STATS_DAYS = 30
/** Raw counts of request rows: last-30-day decided / accepted / reply minutes, today's and the two weeks' declines. */
function scopeCounts(rows, now) {
  const t = Date.parse(now)
  const today = dayOf(now)
  const age = (iso) => (iso ? t - Date.parse(iso) : Infinity)
  const recent = rows.filter((r) => age(r.createdAt) <= STATS_DAYS * DAY_MS)
  const declinedIn = (from, to) => rows.filter((r) => r.status === 'declined' && age(r.repliedAt) >= from * DAY_MS && age(r.repliedAt) < to * DAY_MS).length
  const decided = recent.filter((r) => ['accepted', 'declined', 'expired'].includes(r.status))
  const replies = recent.filter((r) => ['accepted', 'declined'].includes(r.status) && r.repliedAt).map((r) => (Date.parse(r.repliedAt) - Date.parse(r.createdAt)) / 60_000)
  return {
    recent: recent.length,
    decided: decided.length,
    accepted: decided.filter((r) => r.status === 'accepted').length,
    replySum: replies.reduce((a, b) => a + b, 0),
    replyN: replies.length,
    acceptedToday: rows.filter((r) => r.status === 'accepted' && r.repliedAt && dayOf(r.repliedAt) === today).length,
    receivedToday: rows.filter((r) => r.createdAt && dayOf(r.createdAt) === today).length,
    declinedWeek: declinedIn(0, 7),
    declinedLastWeek: declinedIn(7, 14),
  }
}
/**
 * The KPI numbers of a scope without the main branch, from its requests (m2). Rate = accepted ÷ (accepted + declined +
 * expired) of the last 30 days; average reply = mean of repliedAt − createdAt (min 1). No request in 30 days → noData.
 */
function branchStats(rows, now) {
  const c = scopeCounts(rows, now)
  return {
    acceptedToday: c.acceptedToday,
    receivedToday: c.receivedToday,
    declinedWeek: c.declinedWeek,
    declinedFewerThanLastWeek: Math.max(0, c.declinedLastWeek - c.declinedWeek),
    acceptanceDeltaPct: null,
    noData: c.recent === 0,
    acceptancePct: c.decided ? Math.round((100 * c.accepted) / c.decided) : null,
    avgReplyMin: c.replyN ? Math.max(1, Math.round(c.replySum / c.replyN)) : null,
  }
}

// ── Bookings
/**
 * bookingsFor(session, { from, to, doctorId, clinicId, status, channel, includeCancelled = true }) → joined bookings
 * sorted by start. from / to: 'YYYY-MM-DD' (Riyadh days, inclusive). status / channel: a value or an array.
 * Each row: { …booking (no checkInCode), patient, doctor, clinic }.
 */
export async function bookingsFor(s, { from, to, doctorId, clinicId, status, channel, includeCancelled = true } = {}) {
  await requireBookings(s)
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

/** Patient as the browser needs it in lists / boards: name, initials, sex (ICU selects) and the channel mask. */
const slimPatient = (p) => (p ? { id: p.id, name: p.name, initials: p.initials, sex: p.sex ?? null, channels: p.channels ?? {} } : null)
const slimDoctor = (d) => (d ? { id: d.id, name: d.name, initials: d.initials, room: d.room ?? null } : null)
/** A board / KPI row (todayFor): only the fields the Check-ins board, its KPIs and its dialogs read. */
const slimBoardRow = (b) => ({
  id: b.id, branchId: b.branchId, status: b.status, startsAt: b.startsAt, durationMin: b.durationMin, channel: b.channel, payment: b.payment,
  unscheduled: Boolean(b.unscheduled), checkedInAt: b.checkedInAt ?? null, sessionStartedAt: b.sessionStartedAt ?? null, room: b.room ?? null,
  caseId: b.caseId ?? null, doctorId: b.doctorId, clinicId: b.clinicId, service: b.service ?? null,
  ...(b.demoCode ? { demoCode: b.demoCode } : {}),
  patient: slimPatient(b.patient), doctor: slimDoctor(b.doctor),
  // v1.3: the open suggestion (waiting rows' ⋯ menu: withdraw / cancel now).
  timeOffer: b.timeOffer ? { id: b.timeOffer.id, status: b.timeOffer.status, deadline: b.timeOffer.deadline, refundDestination: b.timeOffer.refundDestination ?? null } : null,
})

/** A List row: only the fields the List table, its ⋯ menu and the Reschedule / Cancel dialogs read. */
const listRow = (b) => ({
  id: b.id, status: b.status, startsAt: b.startsAt, durationMin: b.durationMin, channel: b.channel, payment: b.payment,
  checkedInAt: b.checkedInAt ?? null, clinicId: b.clinicId, doctorId: b.doctorId, service: b.service ?? null, priceHalalas: b.priceHalalas ?? 0,
  patient: slimPatient(b.patient), doctor: slimDoctor(b.doctor),
})
export const LIST_STATUSES = ['confirmed', 'checked-in', 'waiting', 'patient-reply', 'no-show', 'cancelled', 'rescheduled']
export const LIST_PER_PAGE = 8

/**
 * bookingsPage(session, { from, to, q, status, channel, clinicId, doctorId, sort = 'asc', page = 1, perPage = 8 })
 * → { rows, total, pages, page, perPage, facets: { clinics: [{ id, name, specialty }], doctors: [{ id, name }],
 *     status: { <list status>: n }, channel: { nabdi, online, walkin } } }
 * Server-side filter / sort / paginate for the List tab (review S5). Same rules as the client filter it replaces:
 *   from / to 'YYYY-MM-DD' (null = all) · status = a list badge status (listBadgeStatus: 'checked-in' = in session or
 *   done) or 'all' · channel = a value or array; empty / null = every channel · q matches the booking id, the
 *   patient's AR / EN name or file number · sort 'asc' | 'desc' by start.
 * `page` is clamped to 1…pages. Facets are counted over the period (before the other filters), so the selects keep
 * their options. Rows carry no contacts: patient = { id, name, initials, sex, channels mask }.
 */
export async function bookingsPage(s, { from = null, to = null, q = '', status = 'all', channel = null, clinicId = null, doctorId = null, sort = 'asc', page = 1, perPage = LIST_PER_PAGE } = {}) {
  await requireBookings(s)
  const day = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null)
  const inPeriod = await bookingsFor(s, { from: day(from) ?? undefined, to: day(to) ?? undefined })
  const ch = channel == null ? null : [].concat(channel).filter(Boolean)
  const needle = typeof q === 'string' ? q.trim().toLowerCase().slice(0, 100) : ''
  const facets = { clinics: [], doctors: [], status: {}, channel: {} }
  const seen = new Set()
  const seenDoc = new Set()
  for (const r of inPeriod) {
    if (r.clinic && !seen.has(r.clinic.id)) { seen.add(r.clinic.id); facets.clinics.push({ id: r.clinic.id, name: r.clinic.name, specialty: r.clinic.specialty ?? null }) }
    if (r.doctor && !seenDoc.has(r.doctor.id)) { seenDoc.add(r.doctor.id); facets.doctors.push({ id: r.doctor.id, name: r.doctor.name }) }
    const st = listBadgeStatus(r)
    if (st) facets.status[st] = (facets.status[st] ?? 0) + 1
    facets.channel[r.channel] = (facets.channel[r.channel] ?? 0) + 1
  }
  const filtered = inPeriod.filter((r) => {
    if (clinicId && clinicId !== 'all' && r.clinicId !== clinicId) return false
    if (doctorId && doctorId !== 'all' && r.doctorId !== doctorId) return false
    if (status && status !== 'all' && listBadgeStatus(r) !== status) return false
    if (ch && ch.length && !ch.includes(r.channel)) return false
    if (needle) {
      const hay = [r.id, r.patient?.name?.ar, r.patient?.name?.en, r.patient?.fileNo].filter(Boolean).join(' ').toLowerCase()
      if (!hay.includes(needle)) return false
    }
    return true
  })
  if (sort === 'desc') filtered.reverse()
  const size = Math.min(Math.max(1, Math.trunc(Number(perPage)) || LIST_PER_PAGE), 50)
  const pages = Math.max(1, Math.ceil(filtered.length / size))
  const current = Math.min(Math.max(1, Math.trunc(Number(page)) || 1), pages)
  return {
    rows: filtered.slice((current - 1) * size, current * size).map(listRow),
    total: filtered.length,
    pages,
    page: current,
    perPage: size,
    facets,
  }
}

/**
 * Today's check-ins (tab 4): { now, date, bookings, board: { expected, waiting, inSession }, kpis }.
 * Board cards carry lateMin / soonMin / waitingMin / sessionMin / canNoShow (computed at `now`; the client
 * re-derives them with useDemoNow + the domain helpers to make them move).
 * Rows are slim (review S5): id, status, startsAt, durationMin, channel, payment, unscheduled, checkedInAt,
 * sessionStartedAt, room, caseId, doctorId, clinicId, service, demoCode (dev), patient { id, name, initials, sex,
 * channels }, doctor { id, name, initials, room }. No full patient objects.
 * kpis: { expected, nabdi, checkedIn, checkedInPct, avgWaitMin, avgWaitYesterdayMin, noShows }.
 */
export async function todayFor(s) {
  await requireBookings(s)
  const now = nowOf(s)
  const date = dayOf(now)
  const yesterday = addDays(date, -1)
  const [full, prevFull] = await Promise.all([bookingsFor(s, { from: date, to: date }), bookingsFor(s, { from: yesterday, to: yesterday })])
  const today = full.map(slimBoardRow)
  const prev = prevFull.map(slimBoardRow)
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
  await requireBookings(s)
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
  await requireBookings(s)
  const [rows, L] = await Promise.all([readCollection('requests'), lookups()])
  const r = rows.find((x) => x.id === id)
  return r && inScope(s)(r) ? noCode(joiner(L)(r)) : null
}

// ── Calendar helpers
/**
 * breaksFor(session, { from, to, doctorId }) → [{ id, branchId, doctorId, startsAt, durationMin }] (Day view «استراحة»).
 * Wave 3: computed from the schedule (the working-day break, 13:00 for 30 min Sun–Wed at Aziziyah, for each doctor
 * whose shift covers it); breaks.json is gone. from / to default to today; at most 63 days.
 */
export async function breaksFor(s, { from, to, doctorId } = {}) {
  await requireBookings(s)
  const today = dayOf(nowOf(s))
  const sets = await readScheduleSets()
  return breaksFromSchedule(sets, { branchIds: scopeIds(s), from: from ?? today, to: to ?? from ?? today, doctorId: doctorId ?? null })
}

/** doctorsFor(session, { clinicId }) → active doctors of the branch(es): [{ id, name, initials, clinicId, room, clinic }]. */
export async function doctorsFor(s, { clinicId } = {}) {
  await requireBookings(s)
  const [users, clinics] = await Promise.all([readCollection('users'), readCollection('clinics')])
  const ids = new Set(scopeIds(s))
  const cl = new Map(clinics.map((c) => [c.id, c]))
  return users
    .filter((u) => u.role === 'doctor' && u.status === 'active')
    .filter((u) => u.branchIds === 'all' || u.branchIds.some((b) => ids.has(b)))
    .filter((u) => !clinicId || u.clinicId === clinicId)
    .map((u) => ({ ...doctorOf(u), clinic: clinicOf(cl.get(u.clinicId)) }))
}

/**
 * servicesFor(session, { clinicId, q }) → bookable catalog rows (Add-service dialog, New booking step 2). q matches the
 * name or group, AR or EN («علاج طبيعي» → the physio rows).
 * Wave 3: a service is in scope when one of its branchIds is; bookable = live or price-review (pending / declined /
 * deleted are left out); HIDDEN services stay (front desk + case plan still book them, brief §6d).
 */
export async function servicesFor(s, { clinicId, q } = {}) {
  await requireBookings(s)
  const rows = await readCollection('services')
  const ids = new Set(scopeIds(s))
  const needle = q?.trim().toLowerCase()
  return rows
    .filter((x) => serviceBranchIds(x).some((b) => ids.has(b)))
    .filter((x) => isBookable(x) && (!clinicId || x.clinicId === clinicId))
    .filter((x) => !needle || [x.name, x.group].some((t) => t && (t.ar.includes(q.trim()) || t.en.toLowerCase().includes(needle))))
}

/**
 * Wave 3: the slot grid comes from Schedule & availability (domain/availability.js, map §9.2). `ctx` = ctxFor(sets,
 * branchId) from src/lib/server/schedule.js: the branch's working days / special hours / holidays, the shifts, the
 * approved leave and the booking rules (step = clinic override or slot + buffer; capacity per hour; notice; window).
 * The Wave 2 SLOT_TIMES / CLOSED_WEEKDAYS are gone.
 *
 * closedReason(ctx, { date, doctorId, clinicId }) → null | 'closed' | 'holiday' | 'leave' | 'no-shift' (the doctor-day).
 * isClosedDay(date, ctx?, { doctorId, clinicId }?) → true when the BRANCH is closed that day (closed / holiday) or the
 *   doctor is on leave. Without ctx it answers the old Friday rule (kept for callers outside a store read).
 */
export const closedReason = (ctx, { date, doctorId, clinicId = null }) => dayPlan(ctx, { date, doctorId, clinicId }).reason
export function isClosedDay(date, ctx, { doctorId = null, clinicId = null } = {}) {
  if (!ctx) return weekdayOf(date) === 5
  const r = closedReason(ctx, { date, doctorId, clinicId })
  return r === 'closed' || r === 'holiday' || r === 'leave'
}

/**
 * The slot grid of one doctor-day from rows already read (bookings + requests): { date, closed, reason, morning,
 * evening } — the Wave 2 shape. Each slot { time, startsAt, disabled, reason: null|'past'|'taken'|'full'|'notice' }
 * (Wave 2's 'booked' is now 'taken'). Day `reason` when closed: 'closed'|'holiday'|'leave'|'no-shift'|'window'.
 * channel: 'walkin' (front desk, default: ignores the minimum notice) | 'nabdi' | 'online'.
 * Pure; the read helpers and the create / reschedule actions share it.
 */
export function slotGrid(rows, now, { doctorId, date, durationMin = 30, ignoreId = null, channel = 'walkin', clinicId = null }, ctx) {
  const plan = dayPlan(ctx, { date, doctorId, clinicId })
  // S10: a channel switched off for the branch offers no NEW slots (day reason 'channelOff'); moving an existing
  // booking (ignoreId = reschedule) is not a new booking and is not affected.
  const channelsOff = ignoreId ? [] : ctx.channelsOff ?? []
  return gridFor(plan, rows, { now, durationMin, doctorId, ignoreId, channel, rules: ctx.rules ?? {}, channelsOff })
}

/**
 * The grid slot at exactly `startsAt` for that doctor / duration, or null when the time is not on the doctor's grid
 * that day (outside the shift ∩ working hours, inside the break, off the step). Check `.disabled` / `.reason`.
 * After-midnight starts (special hours) are looked up on the previous day's grid too.
 */
export function offeredSlot(rows, now, { doctorId, startsAt, durationMin = 30, ignoreId = null, channel = 'walkin', clinicId = null }, ctx) {
  const t = Date.parse(startsAt)
  if (Number.isNaN(t)) return null
  const day = dayOf(startsAt)
  for (const date of [day, addDays(day, -1)]) {
    const grid = slotGrid(rows, now, { doctorId, date, durationMin, ignoreId, channel, clinicId }, ctx)
    const hit = [...grid.morning, ...grid.evening].find((x) => Date.parse(x.startsAt) === t)
    if (hit) return hit
  }
  return null
}

/** The branch a doctor's slots are read for: `branchId` when given, else the session branch if the doctor works there. */
function slotBranch(s, doctor, branchId) {
  const ids = scopeIds(s)
  if (branchId && ids.includes(branchId)) return branchId
  const works = (b) => !doctor || doctor.branchIds === 'all' || doctor.branchIds?.includes(b)
  if (s.branch?.id && ids.includes(s.branch.id) && works(s.branch.id)) return s.branch.id
  return ids.find(works) ?? s.branch?.id
}

/**
 * slotsFor(session, { doctorId, date, durationMin = 30, ignoreId, channel = 'walkin', branchId }) → slotGrid result.
 * Taken = an active booking or awaiting request of the doctor overlaps (ignoreId = the booking being rescheduled).
 * For many days use slotsForDays (one store read).
 */
export async function slotsFor(s, { doctorId, date, durationMin = 30, ignoreId = null, channel = 'walkin', branchId = null }) {
  const days = await slotsForDays(s, { doctorId, dates: [date], durationMin, ignoreId, channel, branchId })
  return days[date]
}

/**
 * slotsForDays(session, { doctorId, dates: ['YYYY-MM-DD'…] (≤ 120), durationMin = 30, ignoreId, channel, branchId })
 * → { [date]: slotsFor result }. Reads bookings + requests + the schedule ONCE (review nit 3).
 */
export async function slotsForDays(s, { doctorId, dates = [], durationMin = 30, ignoreId = null, channel = 'walkin', branchId = null }) {
  await requireBookings(s)
  const [bookings, requests, users, sets] = await Promise.all([readCollection('bookings'), readCollection('requests'), readCollection('users'), readScheduleSets()])
  const doctor = users.find((u) => u.id === doctorId) ?? null
  const ctx = ctxFor(sets, slotBranch(s, doctor, branchId))
  const rows = [...bookings, ...requests].filter((r) => r.doctorId === doctorId)
  const now = nowOf(s)
  const clinicId = doctor?.clinicId ?? null
  return Object.fromEntries(dates.slice(0, 120).map((date) => [date, slotGrid(rows, now, { doctorId, date, durationMin, ignoreId, channel, clinicId }, ctx)]))
}

/** The 7 days (Sunday first) of the week containing `date`. */
export const weekOf = (date) => Array.from({ length: 7 }, (_, i) => addDays(weekStart(date), i))

/**
 * monthCounts(session, { from, to }) → { 'YYYY-MM-DD': { bookings, awaiting } } for the Month view: bookings that
 * hold a slot (cancelled excluded) + awaiting requests on that day.
 */
export async function monthCounts(s, { from, to }) {
  await requireBookings(s)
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
  await requireBookings(s)
  const [cases, bookings, payments, L] = await Promise.all([readCollection('cases'), readCollection('bookings'), readCollection('payments'), lookups()])
  const c = cases.find((x) => x.id === id)
  if (!c || !inScope(s)(c)) return null
  const b = bookings.find((x) => x.id === c.bookingId)
  const channel = b?.channel ?? 'nabdi'
  const rates = await contractRates()
  return {
    ...joiner(L, { withPhone: false })(c),
    booking: b ? { id: b.id, status: b.status, channel: b.channel, payment: b.payment, startsAt: b.startsAt } : null,
    totals: { online: planTotals(c.lines, { channel, payment: 'online', rates }), clinic: planTotals(c.lines, { channel, payment: 'clinic', rates }) },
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
  await requireBookings(s)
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
  await requireBookings(s)
  const users = await readCollection('users')
  const ids = new Set(scopeIds(s))
  return users
    .filter((u) => ['admin', 'receptionist', 'accountant'].includes(u.role) && u.status === 'active')
    .filter((u) => u.branchIds === 'all' || u.branchIds.some((b) => ids.has(b)))
    .map((u) => ({ id: u.id, name: u.name, initials: u.initials, role: u.role }))
}
