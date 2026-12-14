// Wave 3 domain: the slot engine (availability.js), leave helpers (leave.js) and services rules (services.js).
// Worked examples from docs/WAVE3_MAP.md §5.3–§5.6.
import { describe, it, expect } from 'vitest'
import {
  addWorkingDays, affectedBookings, branchDay, coverDoctors, dayPlan, gridFor, shiftConflicts, slotTimes, stepFor, timeOptions, weekSummary, presetFor,
} from '@/lib/domain/availability'
import { leaveDays, leaveDisplayStatus, holidayBadgeKey } from '@/lib/domain/leave'
import { applyPrice, isBookable, nextSeqId, nextStatus, priceDecision, rebaseRange, replyByFor, serviceBranchIds } from '@/lib/domain/services'

const day = (weekday, open, from, to, breakAt, cap) => ({ weekday, open, from, to, breakAt, breakMin: 30, capacityPerHour: cap })
const schedule = {
  id: 'wd-aziziyah', branchId: 'aziziyah',
  days: [
    day(0, true, '08:00', '22:00', '13:00', 3), day(1, true, '08:00', '22:00', '13:00', 3), day(2, true, '08:00', '22:00', '13:00', 3),
    day(3, true, '08:00', '22:00', '13:00', 3), day(4, true, '08:00', '16:00', null, 2), { weekday: 5, open: false }, day(6, true, '16:00', '22:00', null, 2),
  ],
}
const rules = { slotMin: 20, bufferMin: 5, clinicSlotMin: { 'cl-az-dent': 40, 'cl-az-derm': 15 }, windowDays: 30, minNoticeMin: 120, sameDay: true }
const shift = (staffId, date, from, to, branchId = 'aziziyah', id = `${staffId}-${date}-${from}`) => ({ id, staffId, date, from, to, branchId, kind: 'custom' })
const ctx = (over = {}) => ({ branchId: 'aziziyah', schedule, specials: [], holidays: [], leaves: [], shifts: [], rules, ...over })
const booking = (id, doctorId, startsAt, durationMin = 30, status = 'confirmed', branchId = 'aziziyah') => ({ id, doctorId, startsAt, durationMin, status, branchId })

describe('availability · branch day and day plan', () => {
  it('Friday is closed, Thursday 8–4 without break, Sunday has the 13:00 break', () => {
    const c = ctx()
    expect(branchDay(c, '2026-12-18')).toMatchObject({ open: false, reason: 'closed' })
    expect(branchDay(c, '2026-12-17')).toMatchObject({ open: true, from: 480, to: 960, breaks: [] })
    expect(branchDay(c, '2026-12-13').breaks).toEqual([{ from: 780, to: 810 }])
  })

  it('closes for a holiday, leave and no shift; the break splits the window', () => {
    const shifts = [shift('u-rim', '2026-12-13', '08:00', '16:00')]
    expect(dayPlan(ctx({ shifts }), { date: '2026-12-13', doctorId: 'u-x' }).reason).toBe('no-shift')
    const p = dayPlan(ctx({ shifts }), { date: '2026-12-13', doctorId: 'u-rim' })
    expect(p.closed).toBe(false)
    expect(p.windows.map((w) => [w.from, w.to])).toEqual([['08:00', '13:00'], ['13:30', '16:00']])
    const holidays = [{ id: 'HD', from: '2026-12-13', to: '2026-12-13', branchIds: 'all', mode: 'closed' }]
    expect(dayPlan(ctx({ shifts, holidays }), { date: '2026-12-13', doctorId: 'u-rim' }).reason).toBe('holiday')
    const leaves = [{ id: 'LV', staffId: 'u-rim', from: '2026-12-13', to: '2026-12-13', status: 'approved' }]
    expect(dayPlan(ctx({ shifts, leaves }), { date: '2026-12-13', doctorId: 'u-rim' }).reason).toBe('leave')
    // a pending leave does not close anything
    expect(dayPlan(ctx({ shifts, leaves: [{ ...leaves[0], status: 'pending' }] }), { date: '2026-12-13', doctorId: 'u-rim' }).closed).toBe(false)
  })

  it('short-hours holidays replace the day hours', () => {
    const holidays = [{ id: 'HD', from: '2026-12-13', to: '2026-12-13', branchIds: ['aziziyah'], mode: 'short', shortHours: { from: '08:00', to: '14:00' } }]
    const shifts = [shift('u-rim', '2026-12-13', '08:00', '16:00')]
    const p = dayPlan(ctx({ shifts, holidays }), { date: '2026-12-13', doctorId: 'u-rim' })
    expect(p.windows.map((w) => [w.from, w.to])).toEqual([['08:00', '14:00']])
  })

  it('special hours (Ramadan 8 PM–2 AM) replace the shift times and cross midnight', () => {
    const specials = [{ id: 'SH-1', branchId: 'aziziyah', from: '2027-02-08', to: '2027-03-08', opens: '20:00', closes: '02:00', overnight: true, capacityPerHour: 2 }]
    const shifts = [shift('u-rim', '2027-02-14', '08:00', '16:00')]
    const p = dayPlan(ctx({ shifts, specials }), { date: '2027-02-14', doctorId: 'u-rim' })
    expect(p.capacityPerHour).toBe(2)
    expect(p.windows[0]).toMatchObject({ fromMin: 1200, toMin: 1560 })
    const times = slotTimes(p, 20)
    expect(times[0]).toMatchObject({ time: '20:00', nextDay: false })
    expect(times.at(-1)).toMatchObject({ nextDay: true })
  })

  it('step = slot + buffer (25) or the clinic override without buffer (dental 40, derm 15)', () => {
    expect(stepFor(rules, 'cl-az-int')).toMatchObject({ stepMin: 25, slotMin: 20, bufferMin: 5, override: false })
    expect(stepFor(rules, 'cl-az-dent')).toMatchObject({ stepMin: 40, override: true })
    const shifts = [shift('u-rim', '2026-12-13', '08:00', '16:00')]
    const p = dayPlan(ctx({ shifts }), { date: '2026-12-13', doctorId: 'u-rim', clinicId: 'cl-az-int' })
    expect(slotTimes(p, 20).slice(0, 3).map((x) => x.time)).toEqual(['08:00', '08:25', '08:50'])
    // the grid restarts after the break
    expect(slotTimes(p, 20).find((x) => x.min >= 810).time).toBe('13:30')
  })
})

describe('availability · grid reasons', () => {
  const shifts = [shift('u-rim', '2026-12-14', '08:00', '16:00')]
  const plan = dayPlan(ctx({ shifts }), { date: '2026-12-14', doctorId: 'u-rim', clinicId: 'cl-az-int' })
  const now = '2026-12-14T09:00:00+03:00'
  const all = (g) => [...g.morning, ...g.evening]

  it('past, taken, full (capacity per clock hour) and notice (online only)', () => {
    // 25-min grid: 08:00, 08:25 … 10:55, 11:20, 11:45
    const rows = [booking('a', 'u-rim', '2026-12-14T10:55:00+03:00', 20)]
    const walkin = all(gridFor(plan, rows, { now, durationMin: 20, doctorId: 'u-rim', rules }))
    expect(walkin.find((x) => x.time === '08:25').reason).toBe('past')
    expect(walkin.find((x) => x.time === '10:55').reason).toBe('taken')
    expect(walkin.find((x) => x.time === '09:15').reason).toBe(null) // walk-in ignores the 2 h notice
    const online = all(gridFor(plan, [], { now, durationMin: 20, doctorId: 'u-rim', rules, channel: 'nabdi' }))
    expect(online.find((x) => x.time === '09:15').reason).toBe('notice')
    expect(online.find((x) => x.time === '11:20').reason).toBe(null)
    // Thursday capacity 2 per clock hour: two bookings in the 10:xx hour → the other 10:xx starts are 'full'
    const thu = dayPlan(ctx({ shifts: [shift('u-rim', '2026-12-17', '08:00', '16:00')] }), { date: '2026-12-17', doctorId: 'u-rim', clinicId: 'cl-az-int' })
    const busy = [booking('d', 'u-rim', '2026-12-17T10:05:00+03:00', 10), booking('e', 'u-rim', '2026-12-17T10:30:00+03:00', 10)]
    const g = all(gridFor(thu, busy, { now, durationMin: 10, doctorId: 'u-rim', rules }))
    expect(g.find((x) => x.time === '10:55').reason).toBe('full')
    expect(g.find((x) => x.time === '11:20').reason).toBe(null)
  })

  it('closes past the booking window', () => {
    const far = dayPlan(ctx({ shifts: [shift('u-rim', '2027-01-31', '08:00', '16:00')] }), { date: '2027-01-31', doctorId: 'u-rim' })
    expect(gridFor(far, [], { now, doctorId: 'u-rim', rules }).reason).toBe('window')
  })
})

describe('availability · leave, cover, conflicts, summaries', () => {
  it('affectedBookings: confirmed / rescheduled not checked in + awaiting requests, in range and branch', () => {
    const rows = [
      booking('1', 'u-nouf', '2026-12-20T09:00:00+03:00'),
      booking('2', 'u-nouf', '2026-12-21T16:00:00+03:00', 30, 'awaiting-reply'),
      { ...booking('3', 'u-nouf', '2026-12-20T10:00:00+03:00'), checkedInAt: '2026-12-20T09:55:00+03:00' },
      booking('4', 'u-nouf', '2026-12-23T09:00:00+03:00'),
      booking('5', 'u-nouf', '2026-12-22T09:00:00+03:00', 30, 'cancelled'),
      booking('6', 'u-nouf', '2026-12-22T09:00:00+03:00', 30, 'confirmed', 'naseem'),
      booking('7', 'u-rim', '2026-12-20T09:00:00+03:00'),
    ]
    expect(affectedBookings(rows, { staffId: 'u-nouf', branchIds: ['aziziyah'], from: '2026-12-20', to: '2026-12-22' }).map((r) => r.id)).toEqual(['1', '2'])
    expect(affectedBookings(rows, { staffId: 'u-nouf', branchIds: ['aziziyah'], from: '2026-12-20', to: '2026-12-22', fromTime: '09:30' }).map((r) => r.id)).toEqual(['2'])
  })

  it('coverDoctors keeps only doctors free at every affected time', () => {
    const items = [booking('1', 'u-nouf', '2026-12-20T09:00:00+03:00'), booking('2', 'u-nouf', '2026-12-21T16:00:00+03:00')]
    const shifts = [
      shift('u-ahmed', '2026-12-20', '08:00', '16:00'), shift('u-ahmed', '2026-12-21', '14:00', '22:00'),
      shift('u-busy', '2026-12-20', '08:00', '16:00'), shift('u-busy', '2026-12-21', '14:00', '22:00'),
      shift('u-morning', '2026-12-20', '08:00', '16:00'), shift('u-morning', '2026-12-21', '08:00', '16:00'),
    ]
    const c = ctx({ shifts })
    const planFor = (doctorId, date) => dayPlan(c, { date, doctorId, clinicId: 'cl-az-dent' })
    const rows = [...items, booking('x', 'u-busy', '2026-12-21T16:00:00+03:00')]
    const out = coverDoctors([{ id: 'u-ahmed' }, { id: 'u-busy' }, { id: 'u-morning' }], items, { planFor, rows })
    expect(out.map((d) => d.id)).toEqual(['u-ahmed'])
  })

  it('shiftConflicts: same staff, same day, other branch, overlapping', () => {
    const a = shift('u-khalid', '2026-12-15', '14:00', '22:00', 'aziziyah', 'A')
    const b = shift('u-khalid', '2026-12-15', '16:00', '22:00', 'naseem', 'B')
    const c = shift('u-khalid', '2026-12-15', '08:00', '14:00', 'naseem', 'C')
    expect(shiftConflicts([a, b, c]).map(({ a: x, b: y }) => [x.id, y.id])).toEqual([['A', 'B']])
  })

  it('addWorkingDays skips Friday and Saturday (Nabdi reply-by)', () => {
    expect(addWorkingDays('2026-12-11', 2)).toBe('2026-12-14') // Fri 2 Rajab → Mon 5 Rajab (map shows 6 Rajab, D10 keeps the seed literal)
    expect(addWorkingDays('2026-12-13T10:40:00+03:00', 2)).toBe('2026-12-15')
    expect(addWorkingDays('2026-12-17', 1)).toBe('2026-12-20')
    expect(replyByFor('2026-12-16T09:00:00+03:00')).toBe('2026-12-20')
  })

  it('weekSummary: 6 open days, 68 h net of breaks, ≈ 190 slots (drawn data)', () => {
    expect(weekSummary(schedule)).toMatchObject({ openDays: 6, hours: 68, slots: 190 })
  })

  it('presets and time options', () => {
    expect(presetFor('evening', '2026-12-19')).toEqual({ from: '16:00', to: '22:00' })
    expect(presetFor('evening', '2026-12-15')).toEqual({ from: '14:00', to: '22:00' })
    const opts = timeOptions()
    expect(opts[0]).toBe('06:00')
    expect(opts.at(-1)).toBe('23:30')
  })

  it('leave helpers', () => {
    expect(leaveDays({ from: '2026-12-20', to: '2026-12-22' })).toBe(3)
    expect(leaveDisplayStatus({ status: 'approved', from: '2026-11-12', to: '2026-11-12' }, '2026-12-13')).toBe('ended')
    expect(leaveDisplayStatus({ status: 'pending', from: '2026-11-12', to: '2026-11-12' }, '2026-12-13')).toBe('pending')
    expect(holidayBadgeKey({ mode: 'closed', erOpen: true })).toBe('closedEr')
  })
})

describe('services domain', () => {
  it('the 15% rule: 250 → 260 / 287.50 apply, 287.51 / 300 review', () => {
    expect(priceDecision(25000, 26000)).toMatchObject({ decision: 'apply', changePct: 4 })
    expect(priceDecision(25000, 28750).decision).toBe('apply')
    expect(priceDecision(25000, 28751).decision).toBe('review')
    expect(priceDecision(25000, 30000)).toMatchObject({ decision: 'review', changePct: 20 })
  })

  it('rebaseRange scales and clamps; applyPrice sets the live price', () => {
    expect(rebaseRange(25000, 26000, { min: 22000, max: 28000 })).toEqual({ min: 22880, max: 29120 })
    expect(rebaseRange(18000, 20000, { min: 18000, max: 18000 })).toEqual({ min: 20000, max: 20000 })
    const svc = applyPrice({ id: 's', priceHalalas: 25000, minHalalas: 22000, maxHalalas: 28000 }, 26000, 'now')
    expect(svc).toMatchObject({ priceHalalas: 26000, minHalalas: 22880, maxHalalas: 29120, updatedAt: 'now' })
  })

  it('status machine and bookability', () => {
    expect(nextStatus('live', 'edit-price', 'review')).toBe('price-review')
    expect(nextStatus('pending', 'withdraw')).toBe('removed')
    expect(nextStatus('price-review', 'withdraw')).toBe('live')
    expect(nextStatus('live', 'delete')).toBe(null)
    expect(isBookable({ status: 'price-review', visible: true })).toBe(true)
    expect(isBookable({ status: 'live', visible: false })).toBe(true) // hidden stays bookable at the front desk
    expect(isBookable({ status: 'pending' })).toBe(false)
    expect(isBookable({ status: 'live', deletedAt: 'x' })).toBe(false)
    expect(isBookable({ approved: true })).toBe(true) // Wave 2 rows without status
  })

  it('ids and branches', () => {
    expect(nextSeqId('SR', [{ id: 'SR-1' }, { id: 'SR-3' }])).toBe('SR-4')
    expect(nextSeqId('SF', [{ id: 'SF-0355' }], 4)).toBe('SF-0356')
    expect(serviceBranchIds({ branchId: 'aziziyah' })).toEqual(['aziziyah'])
    expect(serviceBranchIds({ branchId: 'aziziyah', branchIds: ['aziziyah', 'naseem'] })).toEqual(['aziziyah', 'naseem'])
  })
})
