import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import {
  listBadgeStatus, calendarStatus, boardColumn, lateMinutes, soonMinutes, waitingMinutes, sessionMinutes, waitTone,
  planTotals, withinLineRange, noShowAllowed, disputeUntil, requestClock, slotTaken, checkedChannels, allowedChannels, activity, dayOf,
} from '@/lib/domain/bookings'
import { nextBookingNo, nextCaseNo, nextPaymentNo } from '@/lib/domain/ids'
import { shellCounts } from '@/lib/domain/counts'
import { sar } from '@/lib/money'

const NOW = '2026-12-13T10:40:00+03:00'
const seed = (name) => JSON.parse(readFileSync(`data/seed/${name}.json`, 'utf8'))

const LINES = [
  { id: 'l1', qty: 8, priceHalalas: sar(180), minHalalas: sar(160), maxHalalas: sar(200) },
  { id: 'l2', qty: 1, priceHalalas: sar(850), minHalalas: sar(800), maxHalalas: sar(900) },
  { id: 'l3', qty: 2, priceHalalas: sar(150), minHalalas: sar(140), maxHalalas: sar(170) },
]

describe('booking statuses', () => {
  it('list badge: in session / done read «حضر», requests «بانتظار ردك»', () => {
    expect(listBadgeStatus({ status: 'in-session' })).toBe('checked-in')
    expect(listBadgeStatus({ status: 'done' })).toBe('checked-in')
    expect(listBadgeStatus({ status: 'waiting' })).toBe('waiting')
    expect(listBadgeStatus({ status: 'awaiting-reply' })).toBe('awaiting-reply')
    expect(listBadgeStatus({ status: 'declined' })).toBeNull()
  })
  it('calendar block keys match booking-calendar BOOKING_STATUS', () => {
    expect(calendarStatus({ status: 'awaiting-reply' })).toBe('awaiting')
    expect(calendarStatus({ status: 'in-session' })).toBe('checked-in')
    expect(calendarStatus({ status: 'rescheduled' })).toBe('confirmed')
    expect(calendarStatus({ status: 'cancelled' })).toBeNull()
  })
})

describe('check-ins board clocks (10:40)', () => {
  const sultan = { status: 'confirmed', startsAt: '2026-12-13T10:20:00+03:00', checkedInAt: null }
  const ghada = { status: 'confirmed', startsAt: '2026-12-13T11:00:00+03:00', checkedInAt: null }
  const maha = { status: 'waiting', startsAt: '2026-12-13T10:00:00+03:00', checkedInAt: '2026-12-13T10:15:00+03:00' }
  const mohammed = { status: 'in-session', startsAt: '2026-12-13T10:30:00+03:00', checkedInAt: '2026-12-13T10:24:00+03:00', sessionStartedAt: '2026-12-13T10:32:00+03:00' }
  it('columns', () => {
    expect(boardColumn(sultan, NOW)).toBe('expected')
    expect(boardColumn(maha, NOW)).toBe('waiting')
    expect(boardColumn(mohammed, NOW)).toBe('in-session')
    expect(boardColumn({ ...sultan, startsAt: '2026-12-14T10:20:00+03:00' }, NOW)).toBeNull()
    expect(boardColumn({ ...maha, status: 'done' }, NOW)).toBeNull()
  })
  it('«متأخر 20 دقيقة» · «بعد 20 دقيقة» · «تنتظر من 25 دقيقة» · «من 8 دقائق»', () => {
    expect(lateMinutes(sultan, NOW)).toBe(20)
    expect(lateMinutes(ghada, NOW)).toBe(0)
    expect(soonMinutes(ghada, NOW)).toBe(20)
    expect(soonMinutes(sultan, NOW)).toBeNull()
    expect(waitingMinutes(maha, NOW)).toBe(25)
    expect(sessionMinutes(mohammed, NOW)).toBe(8)
    expect(waitTone(25)).toBe('warning')
    expect(waitTone(8)).toBe('info')
  })
  it('no-show only 15 min after the slot; dispute 48 h', () => {
    expect(noShowAllowed(sultan, NOW)).toBe(true)
    expect(noShowAllowed({ ...sultan, startsAt: '2026-12-13T10:30:00+03:00' }, NOW)).toBe(false)
    expect(noShowAllowed(maha, NOW)).toBe(false)
    expect(disputeUntil(NOW)).toBe('2026-12-15T10:40:00+03:00')
  })
  it('request countdown: Lama 3:05 left at 10:40', () => {
    expect(requestClock({ createdAt: '2026-12-13T10:28:05+03:00' }, NOW)).toEqual({ secondsLeft: 185, state: 'open' })
    expect(requestClock({ createdAt: '2026-12-13T10:20:00+03:00' }, NOW).state).toBe('expired')
  })
  it('Riyadh day of a UTC time', () => {
    expect(dayOf('2026-12-12T21:30:00Z')).toBe('2026-12-13')
  })
})

describe('case plan money (map §5.3)', () => {
  it('2,590.00 paid online → commission 259.00 + VAT 38.85, fee 64.75 + VAT 9.71, earn 2,217.69 (v1.1)', () => {
    const t = planTotals(LINES)
    expect(t.gross).toBe(259000)
    expect(t.count).toBe(11)
    expect(t.lines).toEqual([144000, 85000, 30000])
    expect(t.commission).toBe(25900)
    expect(t.commissionVat).toBe(3885)
    expect(t.paymentFee).toBe(6475)
    expect(t.paymentFeeVat).toBe(971)
    expect(t.earn).toBe(221769)
    expect(t.vat).toBe(33783)
  })
  it('paid cash → fee 0, commission + its VAT on the monthly invoice, earn 2,292.15', () => {
    const t = planTotals(LINES, { channel: 'nabdi', payment: 'clinic' })
    expect(t.paymentFee).toBe(0)
    expect(t.billedMonthly).toBe(true)
    expect(t.earn).toBe(229215)
  })
  it('empty plan is all zeros', () => {
    expect(planTotals([])).toMatchObject({ gross: 0, commission: 0, paymentFee: 0, earn: 0, count: 0 })
  })
  it('price must stay inside the approved range; sessions 1–99', () => {
    expect(LINES.every(withinLineRange)).toBe(true)
    expect(withinLineRange({ ...LINES[0], priceHalalas: sar(201) })).toBe(false)
    expect(withinLineRange({ ...LINES[0], priceHalalas: sar(159.99) })).toBe(false)
    expect(withinLineRange({ ...LINES[0], qty: 0 })).toBe(false)
    expect(withinLineRange({ ...LINES[0], qty: 1.5 })).toBe(false)
  })
})

describe('helpers', () => {
  it('slot overlap ignores cancelled bookings and the booking being moved', () => {
    const rows = [
      { id: 'a', doctorId: 'd', status: 'confirmed', startsAt: '2026-12-14T10:00:00+03:00', durationMin: 30 },
      { id: 'b', doctorId: 'd', status: 'cancelled', startsAt: '2026-12-14T11:00:00+03:00', durationMin: 30 },
    ]
    expect(slotTaken(rows, { doctorId: 'd', startsAt: '2026-12-14T10:15:00+03:00' })).toBe(true)
    expect(slotTaken(rows, { doctorId: 'd', startsAt: '2026-12-14T10:30:00+03:00' })).toBe(false)
    expect(slotTaken(rows, { doctorId: 'd', startsAt: '2026-12-14T11:00:00+03:00' })).toBe(false)
    expect(slotTaken(rows, { doctorId: 'd', startsAt: '2026-12-14T10:00:00+03:00', ignoreId: 'a' })).toBe(false)
  })
  it('channels', () => {
    expect(checkedChannels({ sms: true, app: true, whatsapp: true, email: false })).toEqual(['app', 'sms', 'whatsapp'])
    expect(allowedChannels(['sms', 'email', 'print'], { sms: true, email: false })).toEqual(['sms'])
    expect(activity('accepted', NOW, 'u-sarah')).toEqual({ at: NOW, type: 'accepted', by: 'u-sarah' })
  })
  it('next NB numbers', () => {
    expect(nextBookingNo([{ id: 'NB-B-4818' }, 'NB-B-4824', { id: 'NB-C-9999' }])).toBe('NB-B-4825')
    expect(nextCaseNo([{ id: 'NB-C-2207' }])).toBe('NB-C-2208')
    expect(nextPaymentNo(['NB-P-5531'])).toBe('NB-P-5532')
    expect(nextPaymentNo([])).toBe('NB-P-0001')
  })
})

describe('Wave 2 seed', () => {
  const bookings = seed('bookings')
  const requests = seed('requests')
  const patients = seed('patients')
  it('4 requests awaiting a reply at Aziziyah → sidebar badge 4 from data', async () => {
    expect(requests.filter((r) => r.status === 'awaiting-reply').map((r) => r.id).sort()).toEqual(['NB-B-4821', 'NB-B-4822', 'NB-B-4823', 'NB-B-4824'])
    const settings = seed('settings')
    expect(settings.demoCounts.bookings).toBeUndefined()
    const counts = await shellCounts({ readCollection: async (n) => (n === 'requests' ? requests : []), branchId: 'aziziyah', fallback: settings.demoCounts })
    expect(counts.bookings).toBe(4)
  })
  it('today at Aziziyah: 24 bookings, 14 checked in, 1 no-show, 15 via Nabdi; Day view = 4 doctors', () => {
    const today = bookings.filter((b) => b.branchId === 'aziziyah' && dayOf(b.startsAt) === '2026-12-13')
    expect(today).toHaveLength(24)
    expect(today.filter((b) => b.checkedInAt)).toHaveLength(14)
    expect(today.filter((b) => b.status === 'no-show')).toHaveLength(1)
    expect(today.filter((b) => b.channel === 'nabdi')).toHaveLength(15)
    expect(new Set(today.map((b) => b.doctorId))).toEqual(new Set(['u-rim', 'u-khalid', 'u-fahad', 'u-nouf']))
  })
  it('the drawn rows', () => {
    const omar = bookings.find((b) => b.id === 'NB-B-4818')
    expect(omar).toMatchObject({ doctorId: 'u-rim', startsAt: '2026-12-13T14:00:00+03:00', payment: 'clinic', priceHalalas: 25000, checkInCode: '482916' })
    expect(bookings.find((b) => b.id === 'NB-B-4790')).toMatchObject({ status: 'in-session', room: '4', caseId: 'NB-C-2207', channel: 'nabdi' })
    expect(requests.find((r) => r.id === 'NB-B-4823').startsAt).toBe('2026-12-13T18:30:00+03:00')
  })
  it('no patient carries a phone or e-mail', () => {
    for (const p of patients) {
      expect(Object.keys(p)).not.toContain('phone')
      expect(Object.keys(p)).not.toContain('email')
      expect(p.phoneMasked).toMatch(/^\+966 5• ••• \d{4}$/)
    }
  })
  it('case NB-C-2207 lines sit inside their ranges; payment code NB-P-5531 live at 10:40', () => {
    const c = seed('cases')[0]
    expect(c.lines.every(withinLineRange)).toBe(true)
    expect(planTotals(c.lines).gross).toBe(259000)
    expect(seed('payments')[0]).toMatchObject({ id: 'NB-P-5531', amountHalalas: 259000, status: 'pending', code: { issuedAt: '2026-12-13T10:39:42+03:00' } })
  })
})
