import { describe, expect, it } from 'vitest'
import { sar } from '@/lib/money'
import { breakdown, sumBreakdowns, refundEffect } from '@/lib/domain/commission'
import { settlementWeek, weekPaidOn, weekDays, settlementNet, weekday } from '@/lib/domain/settlement'
import { replySecondsLeft, replyState, canMarkNoShow, paymentCodeExpired, reviewReplyHoursLeft } from '@/lib/domain/timers'
import { allowedRange, priceChangeDecision, changePercent } from '@/lib/domain/pricing'
import { access, can, canWrite, flowRoles, hiddenModulesFor, roleModules, FLOWS } from '@/lib/domain/roles'
import { toHijri, DEMO_TODAY } from '@/lib/dates'

describe('commission — brief §6b worked examples', () => {
  it('service 250.00 = 217.39 + VAT 32.61; Nabdi 25.00 + payment 6.25 off → you earn 218.75', () => {
    const b = breakdown(sar(250), { channel: 'nabdi', payment: 'online' })
    expect(b.net).toBe(sar(217.39))
    expect(b.vat).toBe(sar(32.61))
    expect(b.commission).toBe(sar(25))
    expect(b.paymentFee).toBe(sar(6.25))
    expect(b.earn).toBe(sar(218.75))
  })

  it('case NB-C-2207: 2,590.00 − 259.00 − 64.75 = 2,266.25 (8 × 180 + 1 × 850 + 2 × 150)', () => {
    const gross = 8 * sar(180) + sar(850) + 2 * sar(150)
    expect(gross).toBe(sar(2590))
    const b = breakdown(gross)
    expect([b.commission, b.paymentFee, b.earn]).toEqual([sar(259), sar(64.75), sar(2266.25)])
    expect(b.vat).toBe(sar(337.83)) // invoice INV-1448-02415 shows VAT 337.83
  })

  it('own-website online pays only the 2.5% payment fee; walk-in pays nothing', () => {
    expect(breakdown(sar(100), { channel: 'online', payment: 'online' })).toMatchObject({ commission: 0, paymentFee: sar(2.5), earn: sar(97.5) })
    expect(breakdown(sar(100), { channel: 'walkin', payment: 'clinic' })).toMatchObject({ commission: 0, paymentFee: 0, earn: sar(100) })
  })

  it('a Nabdi booking paid at the clinic still owes 10%, billed on the monthly invoice, no payment fee', () => {
    const b = breakdown(sar(200), { channel: 'nabdi', payment: 'clinic' })
    expect(b).toMatchObject({ commission: sar(20), paymentFee: 0, billedMonthly: true })
  })

  it('sums lines', () => {
    expect(sumBreakdowns([{ gross: sar(250) }, { gross: sar(250) }]).earn).toBe(sar(437.5))
  })

  it('refund: commission back pro rata, payment fee not returned', () => {
    const r = refundEffect(sar(100), breakdown(sar(200)))
    expect(r.commissionReturned).toBe(sar(10))
    expect(r.feeKept).toBe(sar(2.5))
    expect(r.providerCost).toBe(sar(90))
    expect(() => refundEffect(sar(300), breakdown(sar(200)))).toThrow()
  })
})

describe('weekly settlement', () => {
  it('demo today is Sunday 4 Rajab 1448 = 13 Dec 2026', () => {
    expect(weekday(DEMO_TODAY)).toBe(0)
    expect(toHijri(DEMO_TODAY)).toEqual({ year: 1448, month: 7, day: 4 })
  })

  it('weeks run Sunday → Saturday, close Saturday 11:59 PM, are paid Sunday', () => {
    expect(settlementWeek('2026-12-16')).toEqual({ start: '2026-12-13', end: '2026-12-19', closesAt: '2026-12-19T23:59:00+03:00', payday: '2026-12-20' })
    expect(weekDays('2026-12-13')[0]).toBe('2026-12-13')
    expect(weekDays('2026-12-13')[6]).toBe('2026-12-19')
  })

  it('today (payday) pays 26 Jumada II – 3 Rajab = 6–12 Dec 2026', () => {
    const w = weekPaidOn(DEMO_TODAY)
    expect([w.start, w.end]).toEqual(['2026-12-06', '2026-12-12'])
    expect(toHijri(w.start)).toEqual({ year: 1448, month: 6, day: 26 })
    expect(toHijri(w.end)).toEqual({ year: 1448, month: 7, day: 3 })
    expect(weekPaidOn('2026-12-14')).toBeNull()
  })

  it('21,560.00 − 2,156.00 − 539.00 − refunds 320.00 = 18,545.00', () => {
    const gross = sar(21560)
    const b = breakdown(gross)
    expect([b.commission, b.paymentFee]).toEqual([sar(2156), sar(539)])
    expect(settlementNet({ gross, commission: b.commission, paymentFee: b.paymentFee, refunds: sar(320) }).net).toBe(sar(18545))
  })
})

describe('timers', () => {
  const created = '2026-12-13T09:00:00+03:00'
  it('15-min reply window', () => {
    expect(replySecondsLeft(created, '2026-12-13T09:11:55+03:00')).toBe(185) // the «3:05» chip
    expect(replyState(created, '2026-12-13T09:14:59+03:00')).toBe('open')
    expect(replyState(created, '2026-12-13T09:15:00+03:00')).toBe('expired')
  })
  it('No-show only 15 min after the appointment and only if not checked in', () => {
    const appt = { startsAt: '2026-12-13T10:00:00+03:00' }
    expect(canMarkNoShow(appt, '2026-12-13T10:14:00+03:00')).toBe(false)
    expect(canMarkNoShow(appt, '2026-12-13T10:15:00+03:00')).toBe(true)
    expect(canMarkNoShow({ ...appt, checkedInAt: '2026-12-13T10:02:00+03:00' }, '2026-12-13T10:30:00+03:00')).toBe(false)
  })
  it('payment code valid 10 min; review reply window 48 h', () => {
    expect(paymentCodeExpired(created, '2026-12-13T09:09:59+03:00')).toBe(false)
    expect(paymentCodeExpired(created, '2026-12-13T09:10:00+03:00')).toBe(true)
    expect(reviewReplyHoursLeft('2026-12-13T04:00:00+03:00', '2026-12-13T09:00:00+03:00')).toBe(43) // «باقي 43 ساعة للرد»
  })
})

describe('price-change rule (15%)', () => {
  it('allowed range 250.00 → 212.50 … 287.50', () => {
    expect(allowedRange(sar(250))).toEqual({ min: sar(212.5), max: sar(287.5) })
  })
  it('≤ 15% applies at once; > 15% and new services go to Nabdi review', () => {
    expect(priceChangeDecision(sar(240), sar(250))).toBe('apply') // change log «من 240.00 إلى 250.00»
    expect(priceChangeDecision(sar(350), sar(450))).toBe('review') // teeth cleaning +28.6%
    expect(changePercent(sar(350), sar(450))).toBe(28.6)
    expect(priceChangeDecision(sar(250), sar(287.5))).toBe('apply')
    expect(priceChangeDecision(sar(250), sar(287.51))).toBe('review')
    expect(priceChangeDecision(0, sar(220), { isNew: true })).toBe('review')
    expect(priceChangeDecision(sar(250), sar(250))).toBe('none')
  })
})

describe('roles and module visibility', () => {
  it('has the 32 flows of the design log', () => {
    expect(FLOWS).toHaveLength(32)
    expect(new Set(FLOWS.map((f) => f.id)).size).toBe(32)
  })
  it('role-only actions', () => {
    expect(can('admin', 'pause-bookings')).toBe(true)
    expect(can('receptionist', 'pause-bookings')).toBe(false)
    expect(access('receptionist', 'case-plan')).toBe('open-case-only')
    expect(access('accountant', 'contract-bank')).toBe('read')
    expect(access('field', 'track-visit')).toBe('own')
    expect(can('field', 'visit-status')).toBe(true)
    expect(flowRoles('case-plan')).toEqual(['admin', 'doctor', 'receptionist'])
    // Wave 2 lead decision: Figma shows Sarah (admin) sending the plan.
    expect(can('admin', 'case-plan')).toBe(true)
    expect(can('receptionist', 'case-plan')).toBe(false)
  })
  it('a module switched off for the branch is hidden; so is one the role has no flow in', () => {
    expect(hiddenModulesFor({ branch: { modulesOff: ['home-care'] }, role: 'admin' })).toEqual(['home-care'])
    // Bookings & cases is core per branch: a stray modulesOff entry cannot hide it.
    expect(hiddenModulesFor({ branch: { modulesOff: ['bookings', 'services'] }, role: 'admin' })).toEqual(['services'])
    expect(hiddenModulesFor({ branch: {}, role: 'field' })).toEqual(['bookings', 'services', 'finance', 'reviews'])
    expect(roleModules('accountant').has('finance')).toBe(true)
    // Wave 3 (permissions matrix): doctor views working days / rules and services; accountant views services;
    // the receptionist has no Services flow, so the module stays hidden for them.
    expect(access('doctor', 'working-days')).toBe('read')
    expect(access('doctor', 'slot-rules')).toBe('read')
    expect(access('doctor', 'edit-service')).toBe('read')
    expect(access('accountant', 'edit-service')).toBe('read')
    expect(canWrite('doctor', 'edit-service')).toBe(false)
    expect(canWrite('coordinator', 'edit-service')).toBe(true)
    expect(canWrite('doctor', 'leave-holidays')).toBe(true)
    expect(hiddenModulesFor({ branch: {}, role: 'doctor' })).not.toContain('services')
    expect(hiddenModulesFor({ branch: {}, role: 'accountant' })).not.toContain('services')
    expect(hiddenModulesFor({ branch: {}, role: 'receptionist' })).toContain('services')
    expect(hiddenModulesFor({ branch: {}, role: null })).toEqual(['bookings', 'schedule', 'home-care', 'services', 'finance', 'reviews'])
  })
})

describe('Wave 1 review follow-ups', () => {
  it('week boundary: Saturday 23:59 Riyadh is still the old week, Sunday 00:00 starts the new one', async () => {
    expect(settlementWeek('2026-12-19T23:59:00+03:00').start).toBe('2026-12-13')
    expect(settlementWeek('2026-12-20T00:00:00+03:00').start).toBe('2026-12-20')
    // 21:30 UTC Saturday = 00:30 Sunday in Riyadh
    expect(weekday('2026-12-19T21:30:00Z')).toBe(0)
  })
  it('15% rule never rounds outward: 199.99 → max 229.98', () => {
    expect(allowedRange(19999)).toEqual({ min: 17000, max: 22998 })
    expect(priceChangeDecision(19999, 22999)).toBe('review')
  })
  it('clinic-paid Nabdi bookings skip the settlement; their commission goes to the monthly invoice', async () => {
    const { splitForSettlement } = await import('@/lib/domain/commission')
    const r = splitForSettlement([
      { gross: sar(250), channel: 'nabdi', payment: 'online' },
      { gross: sar(200), channel: 'nabdi', payment: 'clinic' },
      { gross: sar(150), channel: 'walkin', payment: 'clinic' },
    ])
    expect(r.settlement).toEqual({ gross: sar(250), commission: sar(25), paymentFee: sar(6.25), earn: sar(218.75) })
    expect(r.monthlyInvoice).toBe(sar(20))
  })
  it('a refund lowers the settlement by its provider cost', () => {
    const r = refundEffect(sar(100), breakdown(sar(200)))
    const net = settlementNet({ gross: sar(200), commission: sar(20), paymentFee: sar(5), refunds: r.providerCost }).net
    expect(net).toBe(sar(200) - sar(20) - sar(5) - r.providerCost)
  })
  it('pause: the server computes the resume time; a passed timed pause reads as accepting', async () => {
    const { pauseResumeAt, effectiveStatus, combinedStatus } = await import('@/lib/domain/pause')
    const now = '2026-12-13T10:40:00+03:00'
    expect(pauseResumeAt('hour', now)).toBe('2026-12-13T11:40:00+03:00')
    expect(pauseResumeAt('day', now)).toBe('2026-12-14T08:00:00+03:00')
    expect(pauseResumeAt('resume', now)).toBeNull()
    expect(effectiveStatus({ status: 'paused', resumeAt: '2026-12-13T10:00:00+03:00' }, now)).toEqual({ status: 'accepting' })
    const sharaie = { id: 'sharaie', bookingsStatus: { status: 'paused', until: 'date', resumeAt: '2026-12-19T00:00:00+03:00' } }
    expect(combinedStatus([{ id: 'aziziyah' }, sharaie], now)).toEqual({ status: 'accepting', pausedBranchIds: ['sharaie'] })
    expect(combinedStatus([sharaie], now).status).toBe('paused')
  })
})
