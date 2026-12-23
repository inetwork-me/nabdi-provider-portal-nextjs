import 'server-only'
import {
  breaksFor, bookingsFor, doctorsFor, monthCounts, nowOf, requestsFor, servicesFor, weekOf,
} from '@/lib/server/bookings'
import { ACTIVE_STATUSES, calendarStatus, dayOf, minuteOfDay } from '@/lib/domain/bookings'
import { addDays, monthGrid, parseISO, toHijri } from '@/lib/dates'
import { branchDays, readScheduleSets } from '@/lib/server/schedule'

/**
 * Calendar tab data (map §2.3), read on the server through the Wave 2 helpers. Everything shown is counted from the
 * store: Day / Week heads, the Month cells (bookings that hold a slot + awaiting requests) and the blocks.
 *
 * searchParams: view = day | week | month (default day), date = YYYY-MM-DD (default today), group:
 *   day   → 'doctor' (default, «حسب الطبيب») | a clinic id
 *   week  → a clinic id (default: the single-doctor clinic with the most bookings that week, so the blocks read as one
 *           doctor's week as drawn — «عيادة الأسنان» with the seed)
 *   month → 'all' (default, «كل العيادات») | a clinic id
 * doctor = a doctor id (Wave 3: the Schedule doctor page links «شوف اليوم» here). Day: only that doctor's column (even
 *   with no bookings), group = their clinic. Week: their clinic's week. Unknown / out-of-scope ids are ignored.
 */
export const VIEWS = ['day', 'week', 'month']
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/
// Wave 3: closed days come from Schedule › Working days / holidays (branchDays), not a fixed Friday rule. A day is
// closed when every branch in scope is closed (with «كل الفروع» one open branch keeps it open).
async function closedDays(s, from, to) {
  const sets = await readScheduleSets()
  const ids = s.allBranches ? s.branches.map((b) => b.id) : [s.branch?.id].filter(Boolean)
  const per = ids.map((branchId) => branchDays(sets, { branchId, from, to }))
  const out = {}
  for (let d = from; d <= to; d = addDays(d, 1)) out[d] = per.length > 0 && per.every((p) => !p[d]?.open)
  return out
}
/** Weekdays closed in every branch's working days (Week / Month grids take `closedWeekdays`; Fri at the demo branches). */
async function closedWeekdays(s) {
  const sets = await readScheduleSets()
  const ids = s.allBranches ? s.branches.map((b) => b.id) : [s.branch?.id].filter(Boolean)
  const rows = ids.map((id) => sets.schedules.find((x) => x.branchId === id)).filter(Boolean)
  if (!rows.length) return [5]
  return [0, 1, 2, 3, 4, 5, 6].filter((wd) => rows.every((r) => !r.days.find((d) => d.weekday === wd)?.open))
}
const hhmm = (iso) => {
  const m = minuteOfDay(iso)
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

const bookingBlock = (b) => ({
  id: b.id,
  start: hhmm(b.startsAt),
  minutes: b.durationMin ?? 30,
  name: b.patient?.name ?? null,
  service: b.service ?? null,
  status: calendarStatus(b),
  href: `/bookings/${b.id}`,
})
// An awaiting request has no booking yet: its block opens the New requests tab, where it is accepted or declined.
const requestBlock = (r) => ({ ...bookingBlock(r), status: 'awaiting', href: '/bookings' })
// v1.3: every open time offer holds its suggested times (offer-holds.js); each shows as «محجوز لريان» / "Held for Rayan"
// (the view words it from `holdFor`) and opens the waiting booking.
const heldBlocks = (b) =>
  b.timeOffer?.status === 'open'
    ? (b.timeOffer.times ?? []).map((t, i) => ({ id: `${b.id}~h${i}`, start: hhmm(t.startsAt), minutes: b.durationMin ?? 30, holdFor: b.patient?.name ?? null, status: 'held', href: `/bookings/${b.id}`, day: dayOf(t.startsAt) }))
    : []
const breakBlock = (x) => ({ id: x.id, start: hhmm(x.startsAt), minutes: x.durationMin ?? 60, status: 'break' })

export async function calendarData(s, sp = {}) {
  const now = nowOf(s)
  const today = dayOf(now)
  const view = VIEWS.includes(sp.view) ? sp.view : 'day'
  const date = ISO_DAY.test(sp.date ?? '') && !Number.isNaN(parseISO(sp.date).getTime()) ? sp.date : today

  const [doctors, services] = await Promise.all([doctorsFor(s), servicesFor(s)])
  // Clinic order + short specialty («الباطنة») come from the catalog: the Day columns read Reem · Khalid · Fahad · Nouf.
  const clinicOrder = []
  const specialty = {}
  for (const x of services) {
    if (!clinicOrder.includes(x.clinicId)) clinicOrder.push(x.clinicId)
    specialty[x.clinicId] ??= x.group ?? null
  }
  const rank = (id) => (clinicOrder.includes(id) ? clinicOrder.indexOf(id) : 999)
  const docs = doctors
    .map((d) => ({ ...d, specialty: specialty[d.clinicId] ?? d.clinic?.specialty ?? null }))
    .sort((a, b) => rank(a.clinicId) - rank(b.clinicId) || a.id.localeCompare(b.id))
  const clinics = []
  for (const d of docs) if (d.clinic && !clinics.some((c) => c.id === d.clinic.id)) clinics.push({ id: d.clinic.id, name: d.clinic.name, doctors: docs.filter((x) => x.clinicId === d.clinic.id).length })
  const clinicIds = clinics.map((c) => c.id)

  const focus = typeof sp.doctor === 'string' ? (docs.find((d) => d.id === sp.doctor) ?? null) : null
  const base = { view, date, today, now, clinics: clinics.map(({ id, name }) => ({ id, name })), doctor: focus && view !== 'month' ? focus.id : null }

  if (view === 'day') {
    const group = sp.group && clinicIds.includes(sp.group) ? sp.group : focus?.clinicId && clinicIds.includes(focus.clinicId) ? focus.clinicId : 'doctor'
    const clinicId = group === 'doctor' ? undefined : group
    const [bookings, requests, breaks, waiting] = await Promise.all([
      bookingsFor(s, { from: date, to: date, clinicId, includeCancelled: false }),
      requestsFor(s),
      breaksFor(s, { from: date, to: date }),
      bookingsFor(s, { clinicId, status: 'awaiting-patient' }),
    ])
    const candidates = docs.filter((d) => !clinicId || d.clinicId === clinicId)
    const blocks = Object.fromEntries(candidates.map((d) => [d.id, []]))
    for (const b of bookings) if (blocks[b.doctorId] && calendarStatus(b)) blocks[b.doctorId].push(bookingBlock(b))
    for (const r of requests) if (blocks[r.doctorId] && dayOf(r.startsAt) === date) blocks[r.doctorId].push(requestBlock(r))
    for (const b of waiting) for (const h of heldBlocks(b)) if (blocks[b.doctorId] && h.day === date) blocks[b.doctorId].push(h)
    // The doctors working that day (a booking or request on their column; Wave 3: schedule breaks alone don't count,
    // or every doctor on shift would get a column); none at all → every doctor of the group (empty grid).
    const busy = candidates.filter((d) => blocks[d.id].length)
    for (const x of breaks) if (blocks[x.doctorId]) blocks[x.doctorId].push(breakBlock(x))
    const shown = focus && blocks[focus.id] ? [focus] : busy.length ? busy : candidates
    const cols = shown.map((d) => ({ id: d.id, name: d.name, specialty: d.specialty }))
    const closed = (await closedDays(s, date, date))[date]
    return { ...base, group, closed, doctors: cols, blocks: Object.fromEntries(cols.map((d) => [d.id, blocks[d.id]])) }
  }

  if (view === 'week') {
    const days = weekOf(date)
    const from = days[0]
    const to = days[6]
    const [bookings, requests, breaks, waiting] = await Promise.all([
      bookingsFor(s, { from, to, includeCancelled: false }),
      requestsFor(s),
      breaksFor(s, { from, to }),
      bookingsFor(s, { status: 'awaiting-patient' }),
    ])
    let group = sp.group && clinicIds.includes(sp.group) ? sp.group : focus?.clinicId && clinicIds.includes(focus.clinicId) ? focus.clinicId : null
    if (!group) {
      const count = (id) => bookings.filter((b) => b.clinicId === id).length
      const single = clinics.filter((c) => c.doctors === 1).sort((a, b) => count(b.id) - count(a.id))
      group = (single[0] ?? clinics[0])?.id ?? null
    }
    const docIds = new Set(docs.filter((d) => d.clinicId === group).map((d) => d.id))
    const blocks = Object.fromEntries(days.map((d) => [d, []]))
    for (const b of bookings) if (b.clinicId === group && calendarStatus(b)) blocks[dayOf(b.startsAt)]?.push(bookingBlock(b))
    for (const r of requests) if (r.clinicId === group) blocks[dayOf(r.startsAt)]?.push(requestBlock(r))
    for (const b of waiting) if (b.clinicId === group) for (const h of heldBlocks(b)) blocks[h.day]?.push(h)
    for (const x of breaks) if (docIds.has(x.doctorId)) blocks[dayOf(x.startsAt)]?.push(breakBlock(x))
    return { ...base, group, weekStart: from, blocks, closedDays: await closedDays(s, from, to), closedWeekdays: await closedWeekdays(s) }
  }

  // month: the Hijri month of `date`, with the outside days of its first and last weeks.
  const h = toHijri(date)
  const { weeks } = monthGrid('hijri', h.year, h.month)
  const from = weeks[0][0].iso
  const to = weeks[weeks.length - 1][6].iso
  const group = sp.group && clinicIds.includes(sp.group) ? sp.group : 'all'
  let counts
  if (group === 'all') counts = await monthCounts(s, { from, to })
  else {
    // monthCounts has no clinic filter: same rule (slot-holding bookings + awaiting requests), one clinic.
    const [bookings, requests] = await Promise.all([
      bookingsFor(s, { from, to, clinicId: group, status: [...ACTIVE_STATUSES, 'no-show'] }),
      requestsFor(s),
    ])
    counts = {}
    const bump = (d, k) => {
      if (d < from || d > to) return
      counts[d] ??= { bookings: 0, awaiting: 0 }
      counts[d][k]++
    }
    for (const b of bookings) bump(dayOf(b.startsAt), 'bookings')
    for (const r of requests) if (r.clinicId === group) bump(dayOf(r.startsAt), 'awaiting')
  }
  const days = Object.fromEntries(Object.entries(counts).map(([d, c]) => [d, { count: c.bookings, awaiting: c.awaiting }]))
  return { ...base, group, hijri: { year: h.year, month: h.month }, days, closedDays: await closedDays(s, from, to), closedWeekdays: await closedWeekdays(s) }
}
