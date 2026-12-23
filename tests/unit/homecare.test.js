// Home care domain (Wave 4): pure rules against the seeded store files (data/seed, written by `npm run seed`).
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import {
  autoAssignPlan, candidatesFor, eligibility, initialsOf, kmBetween, lateNotesFor, maskMobile, moneyDue, moneyHeld, newestFirst,
  normalizeMobile, pageOf, planAttendance, planProgress, planTotal, rangeDates, rebuildSessions, sessionDates, suggestFor,
  timelineSteps, visitBreakdown, visitDisplayStatus, nextPlanNo, nextVisitNo, lockedSessions, liveBusy, visitPayment,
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
  it('today: 18 visits (v1.2 adds 4826 + 4827), 3 awaiting, Nawaf 12 min late, Turki on the way and not late', () => {
    const today = visits.filter((v) => v.date === TODAY)
    expect(today).toHaveLength(18)
    expect(today.filter((v) => v.status === 'awaiting-assignment').map((v) => v.id).sort()).toEqual(['NB-HV-4823', 'NB-HV-4824', 'NB-HV-4825'])
    expect(visitDisplayStatus(V('NB-HV-4821'))).toBe('late')
    expect(V('NB-HV-4821').field.lateMin).toBe(12)
    expect(visitDisplayStatus(V('NB-HV-4822'))).toBe('on-the-way')
    expect(practitioners.map((p) => p.id).sort()).toEqual(['pr-hind', 'pr-majed', 'pr-mona', 'pr-nawaf', 'pr-rima', 'pr-turki', 'pr-yasser'])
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
  it('150.00 online → 15.00 + VAT 2.25 commission, 3.75 + VAT 0.56 fee, 128.44 earned; 180.00 → 18.00 + 2.70 / 4.50 + 0.68 / 154.12', () => {
    expect(visitBreakdown({ priceHalalas: 15000, channel: 'nabdi', payment: 'online' })).toMatchObject({ commission: 1500, commissionVat: 225, paymentFee: 375, paymentFeeVat: 56, earn: 12844 })
    expect(visitBreakdown({ priceHalalas: 18000, channel: 'nabdi', payment: 'online' })).toMatchObject({ commission: 1800, commissionVat: 270, paymentFee: 450, paymentFeeVat: 68, earn: 15412 })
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
    // S6: plan sessions became visits (history NB-HV-4761…4789, upcoming NB-HV-4828…4861; 4826–4827 = v1.2 IV drips).
    expect(nextVisitNo(visits)).toBe('NB-HV-4864') // v1.3: + 4862 (tour 37) + 4863 (Amal)
    expect(nextPlanNo(plans)).toBe('CP-0118')
    expect(initialsOf('تركي الدوسري')).toBe('تد')
    expect(initialsOf('Turki Al-Dosari')).toBe('TD')
    expect(normalizeMobile('0502386614')).toBe('+966 50 238 6614')
    expect(normalizeMobile('12345')).toBeNull()
    expect(maskMobile('+966 50 238 6614')).toBe('+966 5• ••• 6614')
  })
})

describe('Wave 4 review (S3, S6, S7)', () => {
  it('S6 seed: every live plan session has its visit; every done visit has one home-care payment row (Wave 2 shape)', () => {
    const payments = seed('payments')
    expect(visits).toHaveLength(103) // v1.3: + 4862, 4863
    for (const p of plans) {
      for (const s of p.sessions) {
        if (s.status === 'on-hold') expect(s.visitId).toBeNull()
        else expect(V(s.visitId)).toMatchObject({ planId: p.id, sessionNo: s.no, date: s.date, priceHalalas: s.priceHalalas })
      }
    }
    const done = visits.filter((v) => v.status === 'done')
    const hc = payments.filter((x) => x.source === 'home-care')
    // Wave 5 (D1): a row is written when the money is TAKEN → done visits + every prepaid open / refunded visit.
    // v1.3: NB-HV-4863 (Amal, notification story) has no payment row, so Finance totals stay as drawn in Figma.
    const taken = visits.filter((v) => v.id !== 'NB-HV-4863' && (v.status === 'done' || (v.paid && v.payment !== 'clinic')))
    expect(hc).toHaveLength(taken.length)
    expect(new Set(hc.map((x) => x.visitId)).size).toBe(hc.length)
    expect(payments[0].id).toBe('NB-P-5531')
    for (const v of done) {
      const row = hc.find((x) => x.visitId === v.id)
      expect(row).toMatchObject({ id: v.money.paymentId, amountHalalas: v.priceHalalas, channel: v.channel, status: 'paid', weekStart: v.money.weekStart, caseId: null })
      expect(row.breakdown).toMatchObject({ gross: v.priceHalalas, commission: expect.any(Number), paymentFee: expect.any(Number), vat: expect.any(Number), earn: expect.any(Number) })
      expect(row.prepaidByPlan).toBe(Boolean(v.planId))
    }
  })
  it('S6 visitPayment: online prepaid → paid (mada), pay at home → cash collected by the practitioner, unpaid → pending', () => {
    const v = { ...V('NB-HV-4819'), status: 'done' }
    expect(visitPayment(v, { id: 'NB-P-9', now: '2026-12-13T10:40:00+03:00' })).toMatchObject({ status: 'paid', method: 'mada', payment: 'online', source: 'home-care', weekStart: '2026-12-13', via: 'settlement', prepaidByPlan: false })
    expect(visitPayment({ ...v, payment: 'clinic', paid: false }, { id: 'x', now: v.doneAt })).toMatchObject({ status: 'paid', method: 'cash', receivedBy: 'pr-mona', via: 'monthly-invoice' })
    expect(visitPayment({ ...v, paid: false }, { id: 'x', now: v.doneAt })).toMatchObject({ status: 'pending', method: null, paidAt: null })
  })
  it('S7 live state: Turki (on the way to 4822, wound 45 min) is busy now for 4821 until 11:25; fine for 14:30', () => {
    const turki = practitioners.find((p) => p.id === 'pr-turki')
    const now = '2026-12-13T10:40:00+03:00'
    expect(liveBusy(turki, visits, V('NB-HV-4821'), now)).toEqual({ visitId: 'NB-HV-4822', freeAt: '11:25' })
    expect(eligibility(turki, V('NB-HV-4821'), { ...ctx, now })).toMatchObject({ ok: false, reason: 'busy', busyWith: { visitId: 'NB-HV-4822' } })
    expect(liveBusy(turki, visits, V('NB-HV-4814'), now)).toBeNull()
    expect(liveBusy(turki, visits, V('NB-HV-4821'), null)).toBeNull()
  })
  it('S3 seed: every patient has a verified mobile (SMS channel + masked phone)', () => {
    for (const p of seed('patients')) {
      expect(p.channels.sms).toBe(true)
      expect(p.phoneMasked).toMatch(/\d{4}$/)
    }
  })
})
