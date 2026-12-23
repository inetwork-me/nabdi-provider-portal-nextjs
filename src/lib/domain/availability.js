import { addDays, parseISO } from '@/lib/dates'
import { ACTIVE_STATUSES, overlaps } from './bookings'
import { withBookingHolds } from './offer-holds'

/**
 * Availability = the slot engine of Schedule & availability (Wave 3, docs/WAVE3_MAP.md §5.3, §9.2; WAVE3_PLUMBING.md).
 * Pure: the server (src/lib/server/schedule.js, bookings.js) reads the store once and passes the rows in.
 *
 *   branch day  = the weekday row of `schedules` (open / from / to / 30-min break / capacity per doctor per hour),
 *                 replaced by a special period (Ramadan 8 PM → 2 AM, crosses midnight) or a holiday
 *                 (closed → no bookings; short → its short hours)
 *   doctor day  = branch day ∩ the doctor's shifts at that branch on that date − the break,
 *                 closed by an approved leave (a partial leave with `fromTime` keeps the hours before it on its
 *                 FIRST day only; the following days of that leave are closed in full — review S8)
 *                 During a special period the period's hours replace the shift times (anyone with a shift that day
 *                 works the special hours).
 *   step        = the clinic override (Dental 40, Dermatology 15: no buffer) or branch slot length + buffer (20 + 5)
 *   a slot      = a step start whose start + the service duration fits inside a window
 *
 * Times: 'HH:MM' strings; minutes after midnight internally. A window may end after 24:00 (special hours overnight):
 * minutes ≥ 1440 belong to the next calendar day (`slotTimes` returns `{ time, min, nextDay }`).
 * Every rule that needs "now" takes it as a parameter (ISO +03:00).
 */
const MIN = 60000
const pad = (n) => String(n).padStart(2, '0')

/** 'HH:MM' → minutes after midnight. */
export const toMin = (hhmm) => {
  const [h, m] = String(hhmm).split(':').map(Number)
  return h * 60 + m
}
/** minutes → 'HH:MM' (modulo 24 h). */
export const fromMin = (n) => `${pad(Math.floor((((n % 1440) + 1440) % 1440) / 60))}:${pad(((n % 60) + 60) % 60)}`
/** A valid 'HH:MM' on the 5-minute grid. */
export const isHHMM = (v) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) && toMin(v) % 5 === 0

/** Weekday of an ISO date (0 = Sunday … 6 = Saturday). */
export const weekdayOf = (date) => parseISO(date).getUTCDay()

/** Time Select options (map §5.1): every 30 min from 06:00 to 23:30, plus '00:00' … '05:30' for overnight closes. */
export function timeOptions({ from = '06:00', to = '23:30', stepMin = 30, overnight = false } = {}) {
  const out = []
  for (let m = toMin(from); m <= toMin(to); m += stepMin) out.push(fromMin(m))
  if (overnight) for (let m = 0; m < toMin(from); m += stepMin) out.push(fromMin(m))
  return out
}

/** Shift presets of the Add shift sheet (3.1): morning 8–4, evening 2–10 (Saturday evening 4–10). */
export const SHIFT_PRESETS = {
  morning: { from: '08:00', to: '16:00' },
  evening: { from: '14:00', to: '22:00' },
  saturdayEvening: { from: '16:00', to: '22:00' },
}
export const presetFor = (kind, date) => (kind === 'evening' && weekdayOf(date) === 6 ? SHIFT_PRESETS.saturdayEvening : SHIFT_PRESETS[kind] ?? null)
/** Chip tone of a shift (Staff grid legend): custom shifts starting before noon read as morning. */
export const shiftTone = (shift) => (shift.kind === 'morning' || (shift.kind === 'custom' && toMin(shift.from) < 12 * 60) ? 'morning' : 'evening')

const inRange = (date, from, to) => date >= from && date <= (to ?? from)
const branchMatch = (ids, branchId) => ids === 'all' || (Array.isArray(ids) && ids.includes(branchId))

/** The holiday of the branch on that date (closed or short), or null. */
export const holidayOn = (holidays = [], date, branchId) => holidays.find((h) => branchMatch(h.branchIds, branchId) && inRange(date, h.from, h.to)) ?? null
/** The special period of the branch on that date, or null. */
export const specialOn = (specials = [], date, branchId) => specials.find((p) => p.branchId === branchId && inRange(date, p.from, p.to)) ?? null
/** The approved leave of a staff member covering the date (any branch: leave is per person), or null. */
export const leaveOn = (leaves = [], staffId, date) => leaves.find((l) => l.staffId === staffId && l.status === 'approved' && inRange(date, l.from, l.to)) ?? null

/**
 * branchDay({ schedule, specials, holidays, branchId }, date) → { open, reason: null|'closed'|'holiday',
 *   from, to (minutes; to may pass 1440), breaks: [{ from, to }] (minutes), capacityPerHour, special, holiday, weekday }
 */
export function branchDay({ schedule, specials = [], holidays = [], branchId }, date) {
  const weekday = weekdayOf(date)
  const row = schedule?.days?.find((d) => d.weekday === weekday) ?? null
  const holiday = holidayOn(holidays, date, branchId)
  const base = { weekday, special: null, holiday, breaks: [], capacityPerHour: row?.capacityPerHour ?? 2 }
  if (holiday?.mode === 'closed') return { ...base, open: false, reason: 'holiday', from: 0, to: 0 }
  // Wave 3 review S9: a special period never opens a weekday the branch has closed (Friday stays closed), and a
  // holiday (closed or short hours) inside a period wins over the period.
  if (!row || !row.open) return { ...base, open: false, reason: 'closed', from: 0, to: 0 }
  if (holiday?.mode === 'short' && holiday.shortHours) {
    return { ...base, open: true, reason: null, from: toMin(holiday.shortHours.from), to: toMin(holiday.shortHours.to) }
  }
  const special = specialOn(specials, date, branchId)
  if (special) {
    const from = toMin(special.opens)
    let to = toMin(special.closes)
    if (special.overnight || to <= from) to += 1440
    return { ...base, special, open: true, reason: null, from, to, capacityPerHour: special.capacityPerHour ?? base.capacityPerHour }
  }
  const breaks = row.breakAt ? [{ from: toMin(row.breakAt), to: toMin(row.breakAt) + (row.breakMin ?? 30) }] : []
  return { ...base, open: true, reason: null, from: toMin(row.from), to: toMin(row.to), breaks }
}

/** Cut [cutFrom, cutTo) out of windows [{from,to}] (minutes). */
export function subtract(windows, cutFrom, cutTo) {
  const out = []
  for (const w of windows) {
    if (cutTo <= w.from || cutFrom >= w.to) out.push(w)
    else {
      if (cutFrom > w.from) out.push({ from: w.from, to: cutFrom })
      if (cutTo < w.to) out.push({ from: cutTo, to: w.to })
    }
  }
  return out
}

/** Merge overlapping / touching windows, sorted. */
const merge = (windows) => {
  const s = [...windows].filter((w) => w.to > w.from).sort((a, b) => a.from - b.from)
  const out = []
  for (const w of s) {
    const last = out[out.length - 1]
    if (last && w.from <= last.to) last.to = Math.max(last.to, w.to)
    else out.push({ ...w })
  }
  return out
}

/** Grid step of a clinic (minutes) and the buffer it carries: override → no buffer; else slot + buffer. */
export function stepFor(rules, clinicId) {
  const override = rules?.clinicSlotMin?.[clinicId]
  if (override) return { stepMin: override, slotMin: override, bufferMin: 0, override: true }
  const slotMin = rules?.slotMin ?? 20
  const bufferMin = rules?.bufferMin ?? 5
  return { stepMin: slotMin + bufferMin, slotMin, bufferMin, override: false }
}

/**
 * dayPlan(ctx, { date, doctorId, clinicId }) → {
 *   date, closed, reason: null|'closed'|'holiday'|'leave'|'no-shift', windows: [{ from, to, fromMin, toMin }],
 *   stepMin, slotMin, bufferMin, capacityPerHour, breaks: [{ from, to }], shifts, leave, holiday, special }
 * ctx = { branchId, schedule (schedules row of the branch), specials, holidays, leaves, shifts, rules (bookingRules row) }
 * `shifts` may hold every shift (other staff / branches / dates are ignored).
 */
export function dayPlan(ctx, { date, doctorId, clinicId = null }) {
  const bd = branchDay(ctx, date)
  const step = stepFor(ctx.rules, clinicId)
  const leave = leaveOn(ctx.leaves, doctorId, date)
  const shifts = (ctx.shifts ?? []).filter((x) => x.staffId === doctorId && x.date === date && x.branchId === ctx.branchId)
  const base = {
    date, ...step, capacityPerHour: bd.capacityPerHour, shifts, leave, holiday: bd.holiday, special: bd.special,
    breaks: bd.breaks.map((b) => ({ from: fromMin(b.from), to: fromMin(b.to) })),
  }
  const closed = (reason) => ({ ...base, closed: true, reason, windows: [] })
  if (!bd.open) return closed(bd.reason)
  // S8: `fromTime` applies to the leave's first day only; every other day of the leave is closed in full.
  const partial = leave?.fromTime && date === leave.from ? leave.fromTime : null
  if (leave && !partial) return closed('leave')
  if (!shifts.length) return closed('no-shift')
  let windows = bd.special
    ? [{ from: bd.from, to: bd.to }]
    : merge(shifts.map((x) => ({ from: Math.max(toMin(x.from), bd.from), to: Math.min(toMin(x.to) <= toMin(x.from) ? toMin(x.to) + 1440 : toMin(x.to), bd.to) })))
  for (const b of bd.breaks) windows = subtract(windows, b.from, b.to)
  if (partial) windows = subtract(windows, toMin(partial), 48 * 60)
  windows = windows.filter((w) => w.to > w.from)
  if (!windows.length) return closed(leave ? 'leave' : 'no-shift')
  return { ...base, closed: false, reason: null, windows: windows.map((w) => ({ from: fromMin(w.from), to: fromMin(w.to), fromMin: w.from, toMin: w.to })) }
}

/** Net working minutes of a plan (windows only: break excluded). */
export const planMinutes = (plan) => (plan.closed ? 0 : plan.windows.reduce((s, w) => s + (w.toMin - w.fromMin), 0))

/**
 * slotTimes(plan, durationMin) → [{ time: 'HH:MM', min, nextDay }]: the step grid of each window (it restarts after
 * the break), keeping starts whose start + durationMin fits inside the window. 8:00, 8:25, 8:50 … for a 25-min step.
 */
export function slotTimes(plan, durationMin = 30) {
  if (plan.closed) return []
  const out = []
  for (const w of plan.windows) {
    for (let m = w.fromMin; m + durationMin <= w.toMin; m += plan.stepMin) out.push({ time: fromMin(m), min: m, nextDay: m >= 1440 })
  }
  return out
}

/** ISO start of a slot time on `date` (a nextDay time lands on the following date). */
export const slotStartsAt = (date, slot) => `${slot.nextDay ? addDays(date, 1) : date}T${slot.time}:00+03:00`

const holds = (r) => ACTIVE_STATUSES.includes(r.status) || r.status === 'awaiting-reply'
const hourKey = (iso) => iso.slice(0, 13) // '2026-12-14T09'

/**
 * Bookings / awaiting requests of the doctor that start in the slot's clock hour (capacity per hour per doctor).
 * rows: bookings + requests (any doctor).
 */
export function hourLoad(rows, { doctorId, startsAt, ignoreId = null }) {
  const key = hourKey(startsAt)
  return withBookingHolds(rows).filter((r) => r.id !== ignoreId && r.doctorId === doctorId && holds(r) && hourKey(r.startsAt) === key).length
}

/** Online channels respect the minimum notice / same-day rule; the front desk (walk-in) does not (map §5.3). */
export const ONLINE_CHANNELS = ['nabdi', 'online']

/**
 * gridFor(plan, rows, { now, durationMin, doctorId, ignoreId, channel = 'walkin', rules }) →
 *   { date, closed, reason, morning: [slot], evening: [slot] } — the Wave 2 slotGrid shape.
 * Day reasons: 'closed' | 'holiday' | 'leave' | 'no-shift' | 'window' (after today + windowDays) | 'channelOff'
 * (`channelsOff` holds the channel). A slot whose start + durationMin overlaps a held booking is 'taken' (review S6).
 * slot = { time, startsAt, disabled, reason: null|'past'|'taken'|'full'|'notice' } (precedence in that order).
 * morning = starts before 12:00; evening = the rest (incl. after midnight).
 */
export function gridFor(plan, rows, { now, durationMin = 30, doctorId, ignoreId = null, channel = 'walkin', rules = {}, channelsOff = [] }) {
  const date = plan.date
  rows = withBookingHolds(rows) // v1.3: open time-offer holds are taken (except for the offer's own booking, ignoreId)
  const today = String(now).slice(0, 10)
  const out = { date, closed: plan.closed, reason: plan.reason, morning: [], evening: [] }
  if (plan.closed) return out
  // S10: a channel switched off for the branch (branches[].channelsOff, D11) offers no new slots on that channel.
  if (channelsOff?.includes(channel)) return { ...out, closed: true, reason: 'channelOff' }
  if (rules.windowDays != null && date > addDays(today, rules.windowDays)) return { ...out, closed: true, reason: 'window' }
  const nowMs = Date.parse(now)
  const online = ONLINE_CHANNELS.includes(channel)
  const noticeMs = nowMs + (rules.minNoticeMin ?? 0) * MIN
  for (const st of slotTimes(plan, durationMin)) {
    const startsAt = slotStartsAt(date, st)
    const t = Date.parse(startsAt)
    let reason = null
    if (t <= nowMs) reason = 'past'
    else if (rows.some((r) => r.id !== ignoreId && r.doctorId === doctorId && holds(r) && overlaps(r.startsAt, r.durationMin ?? 30, startsAt, durationMin))) reason = 'taken'
    else if (plan.capacityPerHour && hourLoad(rows, { doctorId, startsAt, ignoreId }) >= plan.capacityPerHour) reason = 'full'
    else if (online && (t < noticeMs || (rules.sameDay === false && date === today))) reason = 'notice'
    const slot = { time: st.time, startsAt, disabled: reason != null, reason }
    ;(st.min < 12 * 60 ? out.morning : out.evening).push(slot)
  }
  return out
}

/** True when [startsAt, +durationMin) sits inside one window of the plan (used for cover doctors). */
export function fitsPlan(plan, startsAt, durationMin = 30) {
  if (plan.closed) return false
  const day = startsAt.slice(0, 10)
  let m = toMin(startsAt.slice(11, 16))
  if (day > plan.date) m += 1440
  return plan.windows.some((w) => m >= w.fromMin && m + durationMin <= w.toMin)
}

/**
 * Bookings / requests a leave, holiday or hours change touches (map §5.4): active bookings not checked in
 * (confirmed / rescheduled) + awaiting requests, between from–to (dates, inclusive).
 * scope: { staffId?, branchIds? ('all' | [ids]), from, to, fromTime? ('HH:MM' on the first day), after? (ISO now:
 * rows that already started are left out — review N2) }.
 */
export function affectedBookings(rows, { staffId = null, branchIds = 'all', from, to, fromTime = null, after = null }) {
  const afterMs = after ? Date.parse(after) : null
  return rows
    .filter((r) => {
      const isBooking = ['confirmed', 'rescheduled'].includes(r.status) && !r.checkedInAt
      if (!isBooking && r.status !== 'awaiting-reply') return false
      if (staffId && r.doctorId !== staffId) return false
      if (!branchMatch(branchIds, r.branchId)) return false
      const d = r.startsAt.slice(0, 10)
      if (!inRange(d, from, to)) return false
      if (fromTime && d === from && r.startsAt.slice(11, 16) < fromTime) return false
      if (afterMs != null && Date.parse(r.startsAt) <= afterMs) return false
      return true
    })
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
}

/** Active bookings of a doctor-day that fall outside the plan's windows (an hours change; kept as they are, D6). */
export function outsideHours(rows, plan, { doctorId }) {
  return rows.filter((r) => r.doctorId === doctorId && holds(r) && r.startsAt.slice(0, 10) === plan.date && !fitsPlan(plan, r.startsAt, r.durationMin ?? 30))
}

/**
 * Cover doctors for `items` (affected bookings of one doctor): doctors (same clinic, passed in by the caller,
 * excluding the one on leave) whose plan on every item's date fits the item, who have nothing overlapping it and who
 * stay within the capacity per clock hour once the items are added (review N3).
 * planFor(doctorId, date, item) → dayPlan (item: the row, so the plan can be read at the item's branch — S7).
 * rows = bookings + requests. → the doctors that can take ALL items, in order.
 */
export function coverDoctors(doctors, items, { planFor, rows }) {
  const moving = new Set(items.map((i) => i.id))
  const others = rows.filter((r) => !moving.has(r.id))
  return doctors.filter((d) => {
    const taken = []
    return items.every((it) => {
      const plan = planFor(d.id, it.startsAt.slice(0, 10), it)
      if (!fitsPlan(plan, it.startsAt, it.durationMin ?? 30)) return false
      if (others.some((r) => r.doctorId === d.id && holds(r) && overlaps(r.startsAt, r.durationMin ?? 30, it.startsAt, it.durationMin ?? 30))) return false
      if (taken.some((r) => overlaps(r.startsAt, r.durationMin ?? 30, it.startsAt, it.durationMin ?? 30))) return false
      const load = hourLoad(others, { doctorId: d.id, startsAt: it.startsAt }) + taken.filter((r) => hourKey(r.startsAt) === hourKey(it.startsAt)).length
      if (plan.capacityPerHour && load >= plan.capacityPerHour) return false
      taken.push(it)
      return true
    })
  })
}

/** Shifts that overlap in time (same staff, same date). */
export const shiftsOverlap = (a, b) => a.staffId === b.staffId && a.date === b.date && toMin(a.from) < toMin(b.to) && toMin(b.from) < toMin(a.to)

/** Cross-branch conflicts (same staff, same date, different branch, overlapping) → [{ a, b }] once per pair. */
export function shiftConflicts(shifts) {
  const out = []
  for (let i = 0; i < shifts.length; i++) {
    for (let j = i + 1; j < shifts.length; j++) {
      const a = shifts[i]
      const b = shifts[j]
      if (a.branchId !== b.branchId && shiftsOverlap(a, b)) out.push({ a, b })
    }
  }
  return out
}

/** Hours of a shift (net of nothing: the break is a branch rule, see planMinutes for bookable time). */
export const shiftMinutes = (s) => {
  const f = toMin(s.from)
  let t = toMin(s.to)
  if (t <= f) t += 1440
  return t - f
}

/** Working days: Sunday–Thursday (Fri/Sat weekend). */
export const WEEKEND = [5, 6]
/**
 * addWorkingDays('2026-12-13', 2) → the date `n` working days after `date` (Sun–Thu; the start day itself never
 * counts). Accepts an ISO date or datetime (Riyadh day). Nabdi's reply-by for a services review (map §5.6, D10).
 */
export function addWorkingDays(date, n, weekend = WEEKEND) {
  let d = String(date).slice(0, 10)
  let left = n
  while (left > 0) {
    d = addDays(d, 1)
    if (!weekend.includes(weekdayOf(d))) left--
  }
  return d
}

/** Week summary of a branch schedule (Working days side card): open days, hours (break excluded), ≈ slots. */
export function weekSummary(schedule) {
  let openDays = 0
  let minutes = 0
  let slots = 0
  for (const d of schedule?.days ?? []) {
    if (!d.open) continue
    openDays++
    let m = toMin(d.to) - toMin(d.from)
    if (d.breakAt) m -= d.breakMin ?? 30
    minutes += m
    slots += (m / 60) * (d.capacityPerHour ?? 0)
  }
  return { openDays, hours: Math.round((minutes / 60) * 10) / 10, minutes, slots: Math.round(slots) }
}

/**
 * Select options of the Booking rules tab + Clinic slot dialog (map §2.3). The drawn values are in each list; the
 * actions accept only these. Minutes unless named otherwise.
 */
export const RULE_OPTIONS = {
  slotMin: [10, 15, 20, 30, 40, 45, 60],
  bufferMin: [0, 5, 10, 15],
  clinicSlotMin: [10, 15, 20, 30, 40, 45, 60],
  windowDays: [7, 14, 30, 60, 90],
  minNoticeMin: [0, 30, 60, 120, 180, 240, 1440],
  noShowAfterMin: [5, 10, 15, 20, 30],
  freeCancelHours: [0, 2, 6, 12, 24, 48],
  blockAfterNoShows: [2, 3, 4, 5],
  confirm: ['auto', 'review'],
}
/** Capacity per hour per doctor: whole number 1–12 (Working days «السعة بالساعة»). */
export const CAPACITY_RANGE = { min: 1, max: 12 }
