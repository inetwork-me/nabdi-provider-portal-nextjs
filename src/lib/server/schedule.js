import 'server-only'
import { readCollection } from './store'
import { nowFor } from './clock'
import { refuseTo, refuseToDashboard } from './bookings'
import { access, can } from '@/lib/domain/roles'
import {
  affectedBookings, branchDay, coverDoctors, dayPlan, fromMin, holidayOn, leaveOn, planMinutes, shiftConflicts, shiftMinutes,
  shiftTone, slotTimes, stepFor, toMin, weekSummary, gridFor,
} from '@/lib/domain/availability'
import { leaveDays, leaveDisplayStatus, holidayBadgeKey } from '@/lib/domain/leave'
import { ACTIVE_STATUSES, dayOf } from '@/lib/domain/bookings'
import { weekStart as sundayOf } from '@/lib/domain/settlement'
import { addDays, fromHijri, hijriMonthLength, toHijri } from '@/lib/dates'

/**
 * Server reads of Schedule & availability (Wave 3, docs/WAVE3_MAP.md §5, §9; contracts in docs/WAVE3_PLUMBING.md).
 * Server pages pass the getSession() result. Every exported read that takes a session calls requireSchedule(s) first
 * (redirect to the Dashboard when the module is hidden for the role / branch), like requireBookings in Wave 2.
 * Every number is computed from the store (slots per week, hours, staff on shift, pending leave, affected bookings…),
 * never hard-coded. Patients carry names only (no contacts).
 *
 * Shared, unguarded internals (also used by the Bookings slot engine and the actions): readScheduleSets(),
 * ctxFor(sets, branchId), planOf(sets, { branchId, doctorId, clinicId, date }), breaksFromSchedule(sets, …).
 */
export const SCHEDULE_SETS = ['schedules', 'specialHours', 'shifts', 'leaves', 'holidays', 'bookingRules', 'branches']

export const canReadSchedule = (s) => Boolean(s && s.role && !(s.hiddenModules ?? []).includes('schedule'))
export async function requireSchedule(s) {
  if (!canReadSchedule(s)) await refuseToDashboard()
}

/**
 * Wave 3 review S1 (lead decision): which Schedule tabs a session may open (routes.js MODULES.schedule.tabs values).
 *   admin        → workingDays, staff, rules, leave (everything)
 *   doctor       → workingDays + rules (read only), leave (own requests + request)
 *   other roles  → leave (own requests + request)
 * Staff grid = admin only. Everyone may open their OWN staff page (/schedule/staff/<own id>); only the staff-schedules
 * flow opens someone else's (canOpenStaffPage). Module hidden → [].
 */
export function scheduleTabsFor(s) {
  if (!canReadSchedule(s)) return []
  const tabs = []
  if (access(s.role, 'working-days') !== 'none') tabs.push('workingDays')
  if (can(s.role, 'staff-schedules')) tabs.push('staff')
  if (access(s.role, 'slot-rules') !== 'none') tabs.push('rules')
  if (access(s.role, 'leave-holidays') !== 'none') tabs.push('leave')
  return tabs
}
/** May the session open the staff page of `staffId`? Own page always; others' only with the staff-schedules flow. */
export const canOpenStaffPage = (s, staffId) => canReadSchedule(s) && (can(s.role, 'staff-schedules') || (Boolean(s.user?.id) && s.user.id === staffId))
/** Only the session's own schedule data (every role without the staff-schedules / approve-leave rights). */
const selfOnly = (s) => !can(s.role, 'staff-schedules') && !can(s.role, 'leave-holidays')
/**
 * Guard of a tab read: module hidden → Dashboard; tab not allowed for the role → /schedule/leave (the tab every role
 * has). Data is never read for a refused tab.
 */
export async function requireScheduleTab(s, tab) {
  await requireSchedule(s)
  if (!scheduleTabsFor(s).includes(tab)) await refuseTo('/schedule/leave')
}

/** Every schedule collection in one read: { schedules, specialHours, shifts, leaves, holidays, bookingRules }. */
export async function readScheduleSets() {
  const rows = await Promise.all(SCHEDULE_SETS.map((c) => readCollection(c)))
  return Object.fromEntries(SCHEDULE_SETS.map((c, i) => [c, rows[i]]))
}

/** The availability ctx of one branch (domain/availability dayPlan). */
export function ctxFor(sets, branchId) {
  return {
    branchId,
    schedule: sets.schedules.find((x) => x.branchId === branchId) ?? null,
    specials: sets.specialHours.filter((x) => x.branchId === branchId),
    holidays: sets.holidays,
    leaves: sets.leaves,
    shifts: sets.shifts,
    rules: sets.bookingRules.find((x) => x.branchId === branchId) ?? null,
    // D11 / review S10: channels switched off for the branch (no new bookings on them).
    channelsOff: (sets.branches ?? []).find((b) => b.id === branchId)?.channelsOff ?? [],
  }
}
export const planOf = (sets, { branchId, doctorId, clinicId = null, date }) => dayPlan(ctxFor(sets, branchId), { date, doctorId, clinicId })

/**
 * Breaks of the Bookings Day / Week views, computed from the schedule (replaces breaks.json): the working-day break
 * (13:00, 30 min Sun–Wed at Aziziyah) for each doctor-day whose shift at that branch covers it.
 * → [{ id: 'br-<doctor>-<date>', branchId, doctorId, startsAt, durationMin }] (Wave 2 shape).
 */
export function breaksFromSchedule(sets, { branchIds, from, to, doctorId = null }) {
  const out = []
  if (!from || !to || to < from) return out
  const last = addDays(from, 62) < to ? addDays(from, 62) : to
  for (const branchId of branchIds) {
    const ctx = ctxFor(sets, branchId)
    for (let date = from; date <= last; date = addDays(date, 1)) {
      const bd = branchDay(ctx, date)
      if (!bd.open || !bd.breaks.length || bd.special) continue
      const staff = new Set(sets.shifts.filter((x) => x.branchId === branchId && x.date === date && (!doctorId || x.staffId === doctorId)).map((x) => x.staffId))
      for (const id of staff) {
        if (leaveOn(sets.leaves, id, date)) continue
        const mine = sets.shifts.filter((x) => x.branchId === branchId && x.date === date && x.staffId === id)
        for (const b of bd.breaks) {
          if (!mine.some((x) => toMin(x.from) <= b.from && toMin(x.to) >= b.to)) continue
          out.push({ id: `br-${id}-${date}`, branchId, doctorId: id, startsAt: `${date}T${fromMin(b.from)}:00+03:00`, durationMin: b.to - b.from })
        }
      }
    }
  }
  return out
}

/** Open / closed per date of a branch (calendar heads, Month cells): { [date]: { open, reason, from, to } } ('HH:MM'). */
export function branchDays(sets, { branchId, from, to }) {
  const ctx = ctxFor(sets, branchId)
  const out = {}
  for (let date = from; date <= to; date = addDays(date, 1)) {
    const bd = branchDay(ctx, date)
    out[date] = { open: bd.open, reason: bd.reason, from: bd.open ? fromMin(bd.from) : null, to: bd.open ? fromMin(bd.to) : null, special: Boolean(bd.special), holidayId: bd.holiday?.id ?? null }
  }
  return out
}

// ── helpers
const scopeIds = (s) => (s.allBranches ? s.branches.map((b) => b.id) : [s.branch?.id].filter(Boolean))
/** The branch a Schedule page works on: ?branch= when the user can open it, else the working (or main) branch. */
export const branchFor = (s, branchId) => (s.branches.some((b) => b.id === branchId) ? branchId : s.branch?.id)
const nowOf = (s) => nowFor(s.settings)
const todayOf = (s) => dayOf(nowOf(s))
export const inBranch = (u, branchId) => u.branchIds === 'all' || (Array.isArray(u.branchIds) && u.branchIds.includes(branchId))
export const person = (u, clinics) => {
  if (!u) return null
  const c = clinics?.get(u.clinicId)
  return {
    id: u.id, name: u.name, initials: u.initials, role: u.role, title: u.title ?? null, clinicId: u.clinicId ?? null, sex: u.sex ?? null,
    // D1: a doctor's specialty comes from their clinic (seed identities win over file B's labels).
    specialty: c?.specialty ?? null, clinic: c ? { id: c.id, name: c.name, specialty: c.specialty } : null, room: u.room ?? null,
  }
}
export async function readPeople() {
  const [users, clinics] = await Promise.all([readCollection('users'), readCollection('clinics')])
  return { users, byId: new Map(users.map((u) => [u.id, u])), clinics: new Map(clinics.map((c) => [c.id, c])) }
}
const staffSort = (a, b) => (a.staffOrder ?? 99) - (b.staffOrder ?? 99) || (a.role === 'doctor' ? 0 : 1) - (b.role === 'doctor' ? 0 : 1) || a.id.localeCompare(b.id)
export async function bookingRows() {
  const [bookings, requests] = await Promise.all([readCollection('bookings'), readCollection('requests')])
  return [...bookings, ...requests]
}
const slimAffected = (r, patients) => ({
  id: r.id, kind: r.status === 'awaiting-reply' ? 'request' : 'booking', status: r.status, startsAt: r.startsAt, durationMin: r.durationMin ?? 30,
  doctorId: r.doctorId, clinicId: r.clinicId, branchId: r.branchId, service: r.service ?? null,
  patient: (() => {
    const p = patients.get(r.patientId)
    return p ? { id: p.id, name: p.name, initials: p.initials } : null
  })(),
})

// ── Working days (/schedule)
/**
 * workingDaysFor(s, { branchId }) → { branchId, branches: [{ id, name, short }], schedule, days: [7 × day row],
 *   summary: { openDays, hours, slots }, specials: [period], canEdit }
 * summary = weekSummary(schedule): hours net of the 30-min break (68 h drawn) and ≈ slots = Σ hours × capacity (190).
 */
export async function workingDaysFor(s, { branchId } = {}) {
  await requireScheduleTab(s, 'workingDays')
  const id = branchFor(s, branchId)
  const sets = await readScheduleSets()
  const schedule = sets.schedules.find((x) => x.branchId === id) ?? null
  return {
    branchId: id,
    branches: s.branches.map((b) => ({ id: b.id, name: b.name, short: b.short })),
    schedule,
    days: schedule?.days ?? [],
    summary: weekSummary(schedule),
    specials: sets.specialHours.filter((x) => x.branchId === id).sort((a, b) => a.from.localeCompare(b.from)),
    canEdit: can(s.role, 'working-days'),
  }
}

// ── Staff schedules (/schedule/staff)
/**
 * staffWeekFor(s, { branchId, weekStart }) → {
 *   branchId, weekStart (Sunday), prevWeek, nextWeek, today, days: [{ date, open, reason, holidayId, today }],
 *   staff: [{ id, name, initials, role, title, specialty, clinic, shifts: { [date]: cell } }],
 *   conflicts: [{ staff, date, shift, other, otherBranch: { id, name } }],
 *   footer: { staff, hours, leaves, conflicts }, empty, canEdit }
 * cell = { kind: 'morning'|'evening'|'leave'|'conflict'|'off'|'closed', shiftId?, from?, to?, shiftKind?, leaveId?,
 *          leaveType?, other? } — the shape StaffWeekGrid / ShiftChip read (`kind`).
 * Rows = staff of the branch with a shift or an approved leave that week (Figma B draws 6; the rest are filled doctors).
 * Hours = Σ shift hours at this branch, leave days excluded.
 */
export async function staffWeekFor(s, { branchId, weekStart } = {}) {
  await requireScheduleTab(s, 'staff')
  const id = branchFor(s, branchId)
  const today = todayOf(s)
  const start = sundayOf(/^\d{4}-\d{2}-\d{2}$/.test(weekStart ?? '') ? weekStart : today)
  const dates = Array.from({ length: 7 }, (_, i) => addDays(start, i))
  const [sets, P] = await Promise.all([readScheduleSets(), readPeople()])
  const ctx = ctxFor(sets, id)
  const days = dates.map((date) => {
    const bd = branchDay(ctx, date)
    return { date, open: bd.open, reason: bd.reason, holidayId: bd.holiday?.id ?? null, today: date === today }
  })
  const inWeek = (x) => x.date >= dates[0] && x.date <= dates[6]
  const weekShifts = sets.shifts.filter(inWeek)
  const here = weekShifts.filter((x) => x.branchId === id)
  const pairs = shiftConflicts(weekShifts).filter(({ a, b }) => a.branchId === id || b.branchId === id)
  const conflictOf = (shift) => {
    const p = pairs.find(({ a, b }) => a.id === shift.id || b.id === shift.id)
    return p ? (p.a.id === shift.id ? p.b : p.a) : null
  }
  const leaveRows = sets.leaves.filter((l) => l.status === 'approved' && l.from <= dates[6] && (l.to ?? l.from) >= dates[0])
  const staffIds = new Set([...here.map((x) => x.staffId), ...leaveRows.filter((l) => l.branchId === id).map((l) => l.staffId)])
  const users = [...staffIds].map((x) => P.byId.get(x)).filter((u) => u && inBranch(u, id)).sort(staffSort)
  let minutes = 0
  const leaveIds = new Set()
  const conflicts = []
  const staff = users.map((u) => {
    const shifts = {}
    days.forEach((d) => {
      const lv = leaveOn(sets.leaves, u.id, d.date)
      const mine = here.filter((x) => x.staffId === u.id && x.date === d.date).sort((a, b) => a.from.localeCompare(b.from))
      if (!d.open) shifts[d.date] = { kind: 'closed', reason: d.reason }
      else if (lv) {
        leaveIds.add(lv.id)
        shifts[d.date] = { kind: 'leave', leaveId: lv.id, leaveType: lv.type, fromTime: lv.fromTime ?? null }
      } else if (mine.length) {
        mine.forEach((x) => (minutes += shiftMinutes(x)))
        const clash = mine.map((x) => [x, conflictOf(x)]).find(([, o]) => o)
        if (clash) {
          const [x, o] = clash
          const ob = s.branches.find((b) => b.id === o.branchId)
          conflicts.push({ staff: person(u, P.clinics), date: d.date, shift: x, other: o, otherBranch: { id: o.branchId, name: ob?.name ?? null } })
          shifts[d.date] = { kind: 'conflict', shiftId: x.id, shiftKind: x.kind, from: x.from, to: x.to, other: { shiftId: o.id, branchId: o.branchId, from: o.from, to: o.to } }
        } else {
          const x = mine[0]
          shifts[d.date] = { kind: shiftTone(x), shiftKind: x.kind, shiftId: x.id, from: x.from, to: x.to, more: mine.slice(1).map((y) => ({ shiftId: y.id, from: y.from, to: y.to })) }
        }
      } else shifts[d.date] = { kind: 'off' }
    })
    return { ...person(u, P.clinics), shifts }
  })
  return {
    branchId: id, weekStart: start, prevWeek: addDays(start, -7), nextWeek: addDays(start, 7), today, days, staff, conflicts,
    footer: { staff: staff.length, hours: Math.round((minutes / 60) * 10) / 10, leaves: leaveIds.size, conflicts: conflicts.length },
    empty: here.length === 0,
    canEdit: can(s.role, 'staff-schedules'),
    canResolve: can(s.role, 'schedule-conflict'),
  }
}

/**
 * Staff the Add shift / Add leave sheets can pick at a branch: active users of the branch (doctors first). → [person]
 * Review N6: a session without the staff-schedules / approve-leave rights gets only itself (it can only pick itself).
 */
export async function staffOptionsFor(s, { branchId } = {}) {
  await requireSchedule(s)
  const P = await readPeople()
  if (selfOnly(s)) {
    const me = s.user ? P.byId.get(s.user.id) : null
    return me ? [person(me, P.clinics)] : []
  }
  const id = branchFor(s, branchId)
  return P.users.filter((u) => u.status === 'active' && inBranch(u, id)).sort(staffSort).map((u) => person(u, P.clinics))
}

// ── Booking rules (/schedule/rules)
/**
 * rulesFor(s, { branchId }) → { branchId, rules, channels: { nabdi, online, walkin } (on = not in branch.channelsOff,
 *   D11), overrides: [{ clinicId, clinic, slotMin }], clinics: [{ id, name }] (branch clinics for the dialog), canEdit }
 */
export async function rulesFor(s, { branchId } = {}) {
  await requireScheduleTab(s, 'rules')
  const id = branchFor(s, branchId)
  const [sets, clinics, branches] = await Promise.all([readScheduleSets(), readCollection('clinics'), readCollection('branches')])
  const rules = sets.bookingRules.find((x) => x.branchId === id) ?? null
  const off = new Set(branches.find((b) => b.id === id)?.channelsOff ?? [])
  const cl = new Map(clinics.map((c) => [c.id, c]))
  return {
    branchId: id,
    rules,
    channels: { nabdi: !off.has('nabdi'), online: !off.has('online'), walkin: !off.has('walkin') },
    overrides: Object.entries(rules?.clinicSlotMin ?? {}).map(([clinicId, slotMin]) => ({ clinicId, clinic: cl.get(clinicId) ? { id: clinicId, name: cl.get(clinicId).name } : null, slotMin })),
    clinics: clinics.filter((c) => c.branchId === id).map((c) => ({ id: c.id, name: c.name })),
    canEdit: can(s.role, 'slot-rules'),
  }
}

// ── Leave & holidays (/schedule/leave)
/**
 * Bookings a leave would touch, live (pending rows, the Add leave check, Review leave).
 * Review S7: a leave closes the person at EVERY branch (leaveOn ignores the branch), so the affected rows are the
 * person's bookings at every branch, not only the leave's. Review N2: pass `now` to leave out rows that already started.
 */
export function leaveAffected(rows, leave, { now = null } = {}) {
  return affectedBookings(rows, { staffId: leave.staffId, branchIds: 'all', from: leave.from, to: leave.to ?? leave.from, fromTime: leave.fromTime ?? null, after: now })
}
/** Hijri month (start, end ISO) of a date. */
const hijriMonthOf = (date) => {
  const h = toHijri(date)
  const first = fromHijri(h.year, h.month, 1)
  return { from: first, to: addDays(first, hijriMonthLength(h.year, h.month) - 1) }
}

/**
 * leavesFor(s, { status = 'all' }) → { rows, stats, holidays, nextHoliday, canApprove, requestOnly, me }
 * rows: [{ …leave, displayStatus ('pending'|'approved'|'declined'|'ended'), days, staff (person), cover (person|null),
 *         affectedCount (pending: computed now; approved: movedCount), requestedBy (person) }], pending first then by date.
 * A request-only user (every non-admin role) sees their own rows only.
 * stats: { waiting, replyBefore (earliest pending start), monthCount, monthDoctors, monthOthers (Hijri month of
 *          today, not declined), affected (Σ pending affected), nextHoliday (holiday row|null) }.
 */
export async function leavesFor(s, { status = 'all' } = {}) {
  await requireScheduleTab(s, 'leave')
  const today = todayOf(s)
  const scope = new Set(scopeIds(s))
  const [sets, P, rows] = await Promise.all([readScheduleSets(), readPeople(), bookingRows()])
  const a = access(s.role, 'leave-holidays')
  const requestOnly = a !== 'full'
  const mine = sets.leaves.filter((l) => scope.has(l.branchId)).filter((l) => !requestOnly || l.staffId === s.user?.id)
  const view = mine.map((l) => {
    const affected = l.status === 'pending' ? leaveAffected(rows, l, { now: nowOf(s) }).length : null
    return {
      ...l,
      displayStatus: leaveDisplayStatus(l, today),
      days: leaveDays(l),
      staff: person(P.byId.get(l.staffId), P.clinics),
      cover: l.coverId ? person(P.byId.get(l.coverId), P.clinics) : null,
      requester: person(P.byId.get(l.requestedBy), P.clinics),
      affectedCount: l.status === 'pending' ? affected : l.movedCount ?? 0,
    }
  })
  const order = { pending: 0, approved: 1, ended: 2, declined: 3 }
  view.sort((x, y) => order[x.displayStatus] - order[y.displayStatus] || x.from.localeCompare(y.from))
  const filtered = status === 'all' ? view : view.filter((r) => r.displayStatus === status)
  const pending = view.filter((r) => r.status === 'pending')
  const month = hijriMonthOf(today)
  const inMonth = view.filter((r) => r.status !== 'declined' && r.from <= month.to && (r.to ?? r.from) >= month.from)
  const hol = holidaysIn(sets.holidays, s, today)
  return {
    rows: filtered,
    stats: {
      waiting: pending.length,
      replyBefore: pending.map((r) => r.from).sort()[0] ?? null,
      monthCount: inMonth.length,
      monthDoctors: inMonth.filter((r) => r.staff?.role === 'doctor').length,
      monthOthers: inMonth.filter((r) => r.staff?.role !== 'doctor').length,
      affected: pending.reduce((n, r) => n + (r.affectedCount ?? 0), 0),
      nextHoliday: hol.find((h) => (h.to ?? h.from) >= today) ?? null,
    },
    holidays: hol,
    canApprove: a === 'full',
    requestOnly,
    me: s.user ? person(s.user, P.clinics) : null,
  }
}
function holidaysIn(holidays, s, today) {
  const scope = scopeIds(s)
  return holidays
    .filter((h) => h.branchIds === 'all' || h.branchIds.some((b) => scope.includes(b)))
    .map((h) => ({ ...h, badge: holidayBadgeKey(h), past: (h.to ?? h.from) < today }))
    .sort((a, b) => a.from.localeCompare(b.from))
}
/** holidaysFor(s) → holidays of the session's branches, sorted, each with `badge` ('closed'|'closedEr'|'short') + `past`. */
export async function holidaysFor(s) {
  await requireScheduleTab(s, 'leave')
  const sets = await readScheduleSets()
  return holidaysIn(sets.holidays, s, todayOf(s))
}

/**
 * Cover doctors for a set of affected rows of `staffId` (same clinic, free at every time: shift covers it at the
 * row's branch, no leave, nothing overlapping, within the capacity per hour). → [person] in staff order. Used by
 * Review leave, approve-leave and resolve-conflict. Each item is checked at its own branch (S7: a leave's rows may sit
 * at several branches); `branchId` is the fallback for rows without one.
 */
export function coversFor(sets, P, rows, { staffId, branchId, items }) {
  const u = P.byId.get(staffId)
  if (!u?.clinicId) return []
  const itemBranches = [...new Set(items.map((it) => it.branchId ?? branchId))]
  const doctors = P.users
    .filter((x) => x.id !== staffId && x.role === 'doctor' && x.status === 'active' && x.clinicId === u.clinicId && itemBranches.every((b) => inBranch(x, b)))
    .sort(staffSort)
  const planFor = (doctorId, date, it) => planOf(sets, { branchId: it?.branchId ?? branchId, doctorId, clinicId: u.clinicId, date })
  return coverDoctors(doctors, items, { planFor, rows }).map((d) => person(d, P.clinics))
}

/**
 * leaveImpact(s, { staffId, from, to, fromTime, leaveId }) → { count, rows: [affected (slim: id, kind, startsAt,
 *   durationMin, service, patient { name, initials })], covers: [person] }. Add leave live check + Review leave list.
 * With leaveId the leave's own fields are used.
 */
export async function leaveImpact(s, { staffId, from, to, fromTime = null, leaveId = null, branchId } = {}) {
  await requireSchedule(s)
  const [sets, P, rows, patients] = await Promise.all([readScheduleSets(), readPeople(), bookingRows(), readCollection('patients')])
  const mine = s.branches.map((b) => b.id)
  const lv = leaveId ? sets.leaves.find((l) => l.id === leaveId && mine.includes(l.branchId)) : null
  const q = lv ?? { staffId, from, to: to ?? from, fromTime, branchId: branchFor(s, branchId) }
  if (!q.staffId || !q.from) return { count: 0, rows: [], covers: [] }
  const items = leaveAffected(rows, q, { now: nowOf(s) })
  const pm = new Map(patients.map((p) => [p.id, p]))
  // Cover doctors are colleagues' names: only for those who approve leave (S1).
  const full = can(s.role, 'leave-holidays')
  return { count: items.length, rows: items.map((r) => slimAffected(r, pm)), covers: full && items.length ? coversFor(sets, P, rows, { staffId: q.staffId, branchId: q.branchId, items }) : [] }
}

/** holidayImpact(s, { from, to, branchIds }) → { count }: bookings on those days in those branches (Add holiday info Alert). */
export async function holidayImpact(s, { from, to, branchIds = 'all' } = {}) {
  await requireSchedule(s)
  if (!from) return { count: 0 }
  const ids = holidayBranches(s, branchIds)
  const rows = await bookingRows()
  return { count: affectedBookings(rows, { branchIds: ids, from, to: to ?? from, after: nowOf(s) }).length }
}
/** Review S4: a holiday's branches resolved for the session: 'all' → the session's own branches; ids outside them dropped. */
export function holidayBranches(s, branchIds) {
  const mine = s.branches.map((b) => b.id)
  return branchIds === 'all' ? mine : [].concat(branchIds ?? []).filter((b) => mine.includes(b))
}

// ── Staff detail (/schedule/staff/[id])
/**
 * staffDetail(s, id, { weekStart }) → null | {
 *   staff (person + branchIds), isDoctor, branches: [{ id, name }] (from this week's shifts, else the user's),
 *   slotMin (clinic override or branch slot length), stepMin, channels: { nabdi, online, walkin } (current branch),
 *   week: { weekStart, rows: [{ date, weekday, open, reason, shifts: [shift], leave, bookings (count), hours }] },
 *   stats: { hours, workingDays, booked, capacity, fillPct, busiestDay, nextLeave },
 *   leaves: [leave + displayStatus + days + cover], movedNote: { count, cover } | null (the latest approved move),
 *   today: { date, now, until, slots: [{ time, startsAt, state: 'booked'|'available', reason }], booked, open } | null }
 * capacity = Σ net shift hours (break excluded) × capacity per hour (map §5.5). Today's slots = now → +3 h (map UNSURE).
 */
export async function staffDetail(s, id, { weekStart } = {}) {
  await requireSchedule(s)
  // S1: someone else's page only with the staff-schedules flow (admin); everyone else sees only their own.
  if (!canOpenStaffPage(s, id)) return null
  const [sets, P, rows, branches] = await Promise.all([readScheduleSets(), readPeople(), bookingRows(), readCollection('branches')])
  const u = P.byId.get(id)
  const scope = scopeIds(s)
  if (!u || !(u.branchIds === 'all' || u.branchIds.some((b) => scope.includes(b)))) return null
  const now = nowOf(s)
  const today = dayOf(now)
  const start = sundayOf(/^\d{4}-\d{2}-\d{2}$/.test(weekStart ?? '') ? weekStart : today)
  const branchId = scope.includes(s.branch?.id) && inBranch(u, s.branch?.id) ? s.branch.id : (Array.isArray(u.branchIds) ? u.branchIds.find((b) => scope.includes(b)) : s.branch?.id)
  const ctx = ctxFor(sets, branchId)
  const isDoctor = u.role === 'doctor'
  const active = rows.filter((r) => r.doctorId === id && (ACTIVE_STATUSES.includes(r.status) || r.status === 'awaiting-reply'))
  const weekRows = []
  let minutes = 0
  let capacity = 0
  for (let i = 0; i < 7; i++) {
    const date = addDays(start, i)
    const bd = branchDay(ctx, date)
    const shifts = sets.shifts.filter((x) => x.staffId === id && x.date === date)
    const plan = dayPlan(ctx, { date, doctorId: id, clinicId: u.clinicId ?? null })
    const leave = leaveOn(sets.leaves, id, date)
    const count = active.filter((r) => dayOf(r.startsAt) === date && r.branchId === branchId).length
    const net = planMinutes(plan)
    if (!leave) shifts.filter((x) => x.branchId === branchId).forEach((x) => (minutes += shiftMinutes(x)))
    capacity += (net / 60) * (plan.capacityPerHour ?? 0)
    weekRows.push({ date, weekday: i, open: bd.open, reason: bd.reason, shifts, leave: leave ? { id: leave.id, type: leave.type } : null, bookings: count, hours: shifts.reduce((m, x) => m + shiftMinutes(x), 0) / 60 })
  }
  const booked = weekRows.reduce((n, r) => n + r.bookings, 0)
  const busiest = weekRows.filter((r) => r.bookings > 0).sort((a, b) => b.bookings - a.bookings)[0] ?? null
  const leaves = sets.leaves
    .filter((l) => l.staffId === id && l.status !== 'declined')
    .map((l) => ({ ...l, displayStatus: leaveDisplayStatus(l, today), days: leaveDays(l), cover: l.coverId ? person(P.byId.get(l.coverId), P.clinics) : null }))
    .sort((a, b) => b.from.localeCompare(a.from))
  const nextLeave = [...leaves].filter((l) => l.status === 'approved' && l.from > today).sort((a, b) => a.from.localeCompare(b.from))[0] ?? null
  const moved = leaves.find((l) => l.status === 'approved' && l.handling === 'move' && l.movedCount > 0) ?? null
  const rules = ctx.rules
  const step = stepFor(rules, u.clinicId)
  const branch = branches.find((b) => b.id === branchId)
  const off = new Set(branch?.channelsOff ?? [])
  let todayView = null
  if (isDoctor) {
    const plan = dayPlan(ctx, { date: today, doctorId: id, clinicId: u.clinicId ?? null })
    const grid = gridFor(plan, rows, { now, durationMin: step.slotMin, doctorId: id, rules: { ...rules, windowDays: null } })
    const untilMin = toMin(now.slice(11, 16)) + 180
    // N4: compare real instants, so after-midnight (nextDay) special-hours slots respect the +3 h window too.
    const untilMs = Date.parse(now) + 180 * 60000
    const all = [...grid.morning, ...grid.evening].filter((x) => x.reason !== 'past' && Date.parse(x.startsAt) < untilMs)
    const slots = all.map((x) => ({ time: x.time, startsAt: x.startsAt, state: x.reason === 'taken' || x.reason === 'full' ? 'booked' : 'available', reason: x.reason }))
    todayView = {
      date: today, now, closed: plan.closed, reason: plan.reason, until: fromMin(Math.min(untilMin, 24 * 60 - 1)),
      slots, booked: slots.filter((x) => x.state === 'booked').length, open: slots.filter((x) => x.state === 'available').length,
      allSlots: slotTimes(plan, step.slotMin).length,
    }
  }
  const shiftBranches = [...new Set(weekRows.flatMap((r) => r.shifts.map((x) => x.branchId)))]
  return {
    staff: { ...person(u, P.clinics), branchIds: u.branchIds },
    isDoctor,
    branchId,
    branches: (shiftBranches.length ? shiftBranches : Array.isArray(u.branchIds) ? u.branchIds : scope).map((b) => {
      const x = branches.find((y) => y.id === b)
      return { id: b, name: x?.name ?? null, short: x?.short ?? null, days: weekRows.filter((r) => r.shifts.some((sh) => sh.branchId === b)).map((r) => r.weekday) }
    }),
    slotMin: step.slotMin,
    stepMin: step.stepMin,
    channels: { nabdi: !off.has('nabdi'), online: !off.has('online'), walkin: !off.has('walkin') },
    week: { weekStart: start, rows: weekRows },
    stats: {
      hours: Math.round((minutes / 60) * 10) / 10,
      workingDays: weekRows.filter((r) => r.shifts.some((x) => x.branchId === branchId) && !r.leave).length,
      booked,
      capacity: Math.round(capacity),
      fillPct: capacity ? Math.round((booked / capacity) * 100) : 0,
      busiestDay: busiest ? busiest.date : null,
      nextLeave,
    },
    leaves,
    movedNote: moved ? { leaveId: moved.id, count: moved.movedCount, cover: moved.cover } : null,
    today: todayView,
    canEdit: can(s.role, 'staff-schedules'),
  }
}

/** Week summary helpers for the Dashboard (Wave 7) and the tabs: staff on shift today at a branch. */
export async function onShiftToday(s, { branchId } = {}) {
  await requireSchedule(s)
  const id = branchFor(s, branchId)
  const today = todayOf(s)
  const sets = await readScheduleSets()
  const ids = new Set(sets.shifts.filter((x) => x.branchId === id && x.date === today && !leaveOn(sets.leaves, x.staffId, today)).map((x) => x.staffId))
  return { date: today, count: ids.size, staffIds: [...ids], closed: !branchDay(ctxFor(sets, id), today).open, holiday: holidayOn(sets.holidays, today, id) }
}
