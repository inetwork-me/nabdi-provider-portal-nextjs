// Home care domain (Wave 4): pure rules against the seeded store files (data/seed, written by `npm run seed`).
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import {
  autoAssignPlan, candidatesFor, eligibility, initialsOf, kmBetween, lateNotesFor, maskMobile, moneyDue, moneyHeld, newestFirst,
  normalizeMobile, pageOf, planAttendance, planProgress, planTotal, rangeDates, rebuildSessions, sessionDates, suggestFor,
  timelineSteps, visitBreakdown, visitDisplayStatus, nextPlanNo, nextVisitNo, lockedSessions,
} from '@/lib/domain/homecare'

const seed = (name) => JSON.parse(readFileSync(path.join(process.cwd(), 'data', 'seed', `${name}.json`), 'utf8'))
const visits = seed('visits')
const practitioners = seed('practitioners')
const districts = seed('districts')
const plans = seed('carePlans')
const TODAY = '2026-12-13'
const ctx = { practitioners: practitioners.filter((p) => p.branchId === 'aziziyah'), visits, districts }
const V = (id) => visits.find((v) => v.id === id)

describe('seed shape (D1, D4)', () => {
  it('today: 16 visits, 3 awaiting, Nawaf 12 min late, Turki on the way and not late', () => {
    const today = visits.filter((v) => v.date === TODAY)
    expect(today).toHaveLength(16)
    expect(today.filter((v) => v.status === 'awaiting-assignment').map((v) => v.id).sort()).toEqual(['NB-HV-4823', 'NB-HV-4824', 'NB-HV-4825'])
    expect(visitDisplayStatus(V('NB-HV-4821'))).toBe('late')
    expect(V('NB-HV-4821').field.lateMin).toBe(12)
    expect(visitDisplayStatus(V('NB-HV-4822'))).toBe('on-the-way')
    expect(practitioners.map((p) => p.id).sort()).toEqual(['pr-hind', 'pr-majed', 'pr-mona', 'pr-nawaf', 'pr-rima', 'pr-turki'])
    expect(practitioners.find((p) => p.id === 'pr-mona').rating).toMatchObject({ value: 4.9, count: 126 })
  })
})

describe('eligibility and assignment', () => {
  it('Hind is on leave, Turki is busy for Haya; Mona is suggested at 2.8 km, free from 10:30', () => {
    const haya = V('NB-HV-4823')
    const hind = practitioners.find((p) => p.id === 'pr-hind')
    expect(eligibility(hind, haya, ctx)).toMatchObject({ ok: false, reason: 'leave' })
    expect(candidatesFor(haya, ctx).find((c) => c.practitionerId === 'pr-turki')).toMatchObject({ ok: false, reason: 'busy' })
    expect(suggestFor(haya, ctx)).toMatchObject({ practitionerId: 'pr-mona', km: 2.8, freeFrom: '10:30' })
  })
  it('auto-assign: Haya → Mona, Khalid → Rima, Munira → Nawaf; late note for Nawaf (12 min)', () => {
    const awaiting = visits.filter((v) => v.date === TODAY && v.status === 'awaiting-assignment')
    const plan = autoAssignPlan(awaiting, ctx)
    expect(plan.assigned.map((a) => [a.id, a.practitionerId])).toEqual([
      ['NB-HV-4823', 'pr-mona'], ['NB-HV-4824', 'pr-rima'], ['NB-HV-4825', 'pr-nawaf'],
    ])
    expect(plan.unplaced).toEqual([])
    expect(plan.lateNotes).toEqual([{ practitionerId: 'pr-nawaf', lateMin: 12, visitId: 'NB-HV-4821' }])
    expect(lateNotesFor(['pr-turki'], visits)).toEqual([])
  })
  it('km on the district grid', () => {
    expect(kmBetween({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5)
    expect(kmBetween(null, { x: 1, y: 1 })).toBeNull()
  })
})

describe('money (Wave 1 commission rules)', () => {
  it('150.00 online → 15.00 commission, 3.75 fee, 131.25 earned; 180.00 → 18.00 / 4.50 / 157.50', () => {
    expect(visitBreakdown({ priceHalalas: 15000, channel: 'nabdi', payment: 'online' })).toMatchObject({ commission: 1500, paymentFee: 375, earn: 13125 })
    expect(visitBreakdown({ priceHalalas: 18000, channel: 'nabdi', payment: 'online' })).toMatchObject({ commission: 1800, paymentFee: 450, earn: 15750 })
  })
  it('held while open, due in the confirmation week at check-out', () => {
    const v = { priceHalalas: 15000, channel: 'nabdi', payment: 'online' }
    expect(moneyHeld(v)).toMatchObject({ status: 'held', weekStart: null, via: 'settlement' })
    expect(moneyDue(v, '2026-12-13T11:20:00+03:00')).toMatchObject({ status: 'due', weekStart: '2026-12-13' })
    expect(moneyDue({ ...v, payment: 'clinic' }, '2026-12-16T09:00:00+03:00')).toMatchObject({ via: 'monthly-invoice', weekStart: '2026-12-13' })
  })
})

describe('timeline', () => {
  it('on the way: current step with ETA; in session: arrived done, code current', () => {
    const way = timelineSteps(V('NB-HV-4821'))
    expect(way.find((s) => s.key === 'on-the-way')).toMatchObject({ state: 'current', lateMin: 12 })
    expect(way.find((s) => s.key === 'left').state).toBe('done')
    const session = timelineSteps(V('NB-HV-4820'))
    expect(session.find((s) => s.key === 'arrived').state).toBe('done')
    expect(session.find((s) => s.key === 'confirmed').state).toBe('current')
  })
  it('cancelled ends with a destructive step', () => {
    const steps = timelineSteps(V('NB-HV-4809'))
    expect(steps.at(-1)).toMatchObject({ key: 'cancelled', state: 'destructive' })
  })
})

describe('care plans', () => {
  const cp = plans.find((p) => p.id === 'CP-0112')
  it('CP-0112: session 5 of 12 (42%), total 2,160.00, attendance 100%', () => {
    expect(planProgress(cp)).toMatchObject({ n: 5, total: 12, pct: 42 })
    expect(planTotal(cp)).toBe(216000)
    expect(planAttendance(cp).pct).toBe(100)
    expect(lockedSessions(cp)).toHaveLength(5)
  })
  it('session dates per frequency', () => {
    expect(sessionDates('2026-12-14', 'every-other-day', 3)).toEqual(['2026-12-14', '2026-12-16', '2026-12-18'])
    expect(sessionDates('2026-12-14', 'three-week', 4)).toEqual(['2026-12-14', '2026-12-16', '2026-12-18', '2026-12-21'])
    expect(sessionDates('2026-12-13', 'twice-week', 3)).toEqual(['2026-12-13', '2026-12-16', '2026-12-20'])
  })
  it('edit keeps locked sessions and the rhythm; more sessions continue it', () => {
    const next = rebuildSessions(cp, { sessionsTotal: 14, frequency: cp.frequency, practitionerId: cp.practitionerId, startDate: cp.startDate, time: cp.time, priceHalalas: cp.priceHalalas, today: TODAY })
    expect(next).toHaveLength(14)
    expect(next.slice(0, 5).map((s) => s.status)).toEqual(['done', 'done', 'done', 'done', 'in-session'])
    const upcomingBefore = cp.sessions.filter((s) => s.status === 'scheduled').map((s) => s.date)
    expect(next.slice(5, 12).map((s) => s.date)).toEqual(upcomingBefore)
    expect(next.map((s) => s.no)).toEqual(Array.from({ length: 14 }, (_, i) => i + 1))
  })
})

describe('lists, ids and formatting', () => {
  it('page math: correct page count and clamping (pager defect fix)', () => {
    expect(pageOf(36, 1, 10)).toMatchObject({ pages: 4, from: 1, to: 10 })
    expect(pageOf(36, 9, 10)).toMatchObject({ page: 4, from: 31, to: 36 })
    expect(pageOf(0, 1, 10)).toMatchObject({ pages: 1, from: 0, to: 0 })
  })
  it('ranges and newest-first', () => {
    expect(rangeDates('today-yesterday', TODAY)).toEqual({ from: '2026-12-12', to: TODAY })
    expect(rangeDates('all', TODAY)).toBeNull()
    const rows = [{ id: 'A', date: TODAY, time: '09:00' }, { id: 'B', date: TODAY, time: '13:30' }, { id: 'C', date: '2026-12-12', time: '16:00' }]
    expect([...rows].sort(newestFirst).map((r) => r.id)).toEqual(['B', 'A', 'C'])
  })
  it('ids, initials (first + last letter), masked mobiles', () => {
    expect(nextVisitNo(visits)).toBe('NB-HV-4826')
    expect(nextPlanNo(plans)).toBe('CP-0118')
    expect(initialsOf('تركي الدوسري')).toBe('تد')
    expect(initialsOf('Turki Al-Dosari')).toBe('TD')
    expect(normalizeMobile('0502386614')).toBe('+966 50 238 6614')
    expect(normalizeMobile('12345')).toBeNull()
    expect(maskMobile('+966 50 238 6614')).toBe('+966 5• ••• 6614')
  })
})
