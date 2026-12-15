// Finance domain (Wave 5): pure rules + the seeded weeks (data/seed, written by `npm run seed`).
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import {
  heldTotal, invoiceStatus, lineState, nabdiInvoiceAmount, nabdiInvoiceSchedule, paymentLines, rangeError, refundPlan, refundWeek,
  requestDisplay, requestOverdue, revenueFor, settlementLines, statementRange, transferRef, transferSteps, weekLines, weekStatus,
  weekTotals, weeksBack, normalizeMethod, gatewayOf,
} from '@/lib/domain/finance'
import { breakdown } from '@/lib/domain/commission'
import { settlementWeek, weekStart } from '@/lib/domain/settlement'
import { nextDocNo, nextSeqNo, isDocNo } from '@/lib/domain/ids'

const seed = (name) => JSON.parse(readFileSync(path.join(process.cwd(), 'data', 'seed', `${name}.json`), 'utf8'))
const NOW = '2026-12-13T10:40:00+03:00'
const payments = seed('payments')
const refunds = seed('refunds')
const nabdiInvoices = seed('nabdiInvoices')
const transfers = seed('transfers')
const invoices = seed('invoices')
const lines = settlementLines(payments)
const totals = (week) => weekTotals({ lines, refunds, nabdiInvoices, payments, week })

describe('Riyadh weeks', () => {
  it('Sunday → Saturday in Riyadh time; Sat 23:59 Riyadh still belongs to the week, Sun 00:00 starts the next', () => {
    expect(weekStart('2026-12-12T23:59:00+03:00')).toBe('2026-12-06')
    expect(weekStart('2026-12-12T21:30:00Z')).toBe('2026-12-13') // 00:30 Sunday in Riyadh
    expect(settlementWeek('2026-12-09')).toMatchObject({ start: '2026-12-06', end: '2026-12-12', payday: '2026-12-13' })
    expect(weeksBack('2026-12-15', 3)).toEqual(['2026-12-13', '2026-12-06', '2026-11-29'])
  })
  it('week status: collecting before Sat 23:59, paying today once sent, paid when reached', () => {
    const t0 = transfers.find((t) => t.weekStart === '2026-12-06')
    expect(weekStatus('2026-12-13', null, NOW)).toBe('collecting')
    expect(weekStatus('2026-12-06', t0, NOW)).toBe('paying-today')
    expect(weekStatus('2026-12-06', { ...t0, sentAt: null }, NOW)).toBe('closed')
    expect(weekStatus('2026-11-29', transfers.find((t) => t.weekStart === '2026-11-29'), NOW)).toBe('paid')
    const steps = transferSteps('2026-12-06', t0, NOW)
    expect(steps.map((s) => s.state)).toEqual(['done', 'done', 'done', 'current'])
    expect(steps[2].ref).toBe('TRF-1448-0704-7731')
    expect(t0.sentAt).toBe('2026-12-13T08:05:00+03:00')
    expect(transferRef('2026-12-06', 7731)).toBe('TRF-1448-0704-7731')
  })
})

describe('commission, fee and VAT per channel (D3)', () => {
  it('Nabdi online 10% + 2.5%; own website 0% + 2.5%; walk-in / clinic no fee; Nabdi at clinic billed monthly', () => {
    expect(breakdown(259000, { channel: 'nabdi', payment: 'online' })).toMatchObject({ commission: 25900, paymentFee: 6475, earn: 226625, vat: 33783 })
    expect(breakdown(115000, { channel: 'online', payment: 'online' })).toMatchObject({ commission: 0, paymentFee: 2875 })
    expect(breakdown(25000, { channel: 'walkin', payment: 'clinic' })).toMatchObject({ commission: 0, paymentFee: 0, billedMonthly: false })
    expect(breakdown(25000, { channel: 'nabdi', payment: 'clinic' })).toMatchObject({ commission: 2500, paymentFee: 0, billedMonthly: true })
  })
  it('method / gateway names', () => {
    expect(normalizeMethod('applepay')).toBe('applePay')
    expect(gatewayOf('tamara')).toBe('tamara')
    expect(gatewayOf('mada')).toBe('myfatoorah')
    expect(gatewayOf('mada', 'clinic')).toBe('clinic')
  })
})

describe('held / due / refunded lines', () => {
  const p = { id: 'P', status: 'paid', payment: 'online', channel: 'nabdi', amountHalalas: 36000, lines: [
    { no: 1, amountHalalas: 18000, confirmedAt: '2026-12-08T10:00:00+03:00' }, { no: 2, amountHalalas: 18000, confirmedAt: null },
  ] }
  it('a plan row gives one line per session; unconfirmed = held, confirmed = due in its week', () => {
    const ls = paymentLines(p)
    expect(ls.map((l) => [l.no, l.settleWeek, lineState(l)])).toEqual([[1, '2026-12-06', 'confirmed'], [2, null, 'held']])
    expect(heldTotal(ls)).toEqual({ amount: 18000, count: 1 })
    expect(weekLines(settlementLines([p]), '2026-12-06')).toHaveLength(1)
  })
  it('a refund takes held money first (costs 0), then confirmed money (commission back pro rata, fee kept)', () => {
    expect(refundPlan(p, 18000)).toMatchObject({ heldPart: 18000, settledPart: 0, providerCost: 0, commissionReturned: 0 })
    const r = refundPlan(p, 27000)
    expect(r).toMatchObject({ heldPart: 18000, settledPart: 9000, commissionReturned: 900, providerCost: 8100 })
    expect(r.feeKept).toBe(225) // review B1: the fee is kept on the settled part only (held money never paid a fee)
    expect(() => refundPlan(p, 36001)).toThrow()
    expect(refundPlan({ ...p, payment: 'clinic', lines: null, confirmedAt: null }, 1000)).toMatchObject({ settles: false, providerCost: 1000 })
  })
  it('refund week = the week it was sent; free refunds never touch a settlement', () => {
    expect(refundWeek({ status: 'done', sentAt: '2026-12-12T15:05:00+03:00', effect: { providerCost: 9000, settles: true } })).toBe('2026-12-06')
    expect(refundWeek({ status: 'done', sentAt: '2026-12-12T15:05:00+03:00', effect: { providerCost: 0, settles: true } })).toBeNull()
  })
  it('invoice status from the refunded amount', () => {
    expect([invoiceStatus(35000, 0), invoiceStatus(35000, 10000), invoiceStatus(35000, 35000)]).toEqual(['paid', 'partly-refunded', 'refunded'])
  })
  it('a refund request unanswered after 48 h goes to Nabdi (never auto-approved)', () => {
    const rq = { status: 'awaiting', dueAt: '2026-12-15T08:40:00+03:00' }
    expect(requestOverdue(rq, NOW)).toBe(false)
    expect(requestOverdue(rq, '2026-12-15T08:40:00+03:00')).toBe(true)
    expect(requestDisplay({ status: 'approved' }, { status: 'refunding' })).toBe('refunding')
    expect(requestDisplay({ status: 'auto' }, { status: 'done' })).toBe('refunded')
  })
})

describe('seeded weeks (D2) and the monthly Nabdi invoice (D5)', () => {
  it('every drawn paid week holds: sessions + value', () => {
    const want = { '2026-11-08': [109, 1648000], '2026-11-15': [118, 1732000], '2026-11-22': [124, 1820000], '2026-11-29': [131, 1984000], '2026-12-06': [195, 3877000] } // 6–12 Dec: live since Wave 7 D2 (real 7–12 Dec bookings, drawn 146 · 21,560.00)
    for (const [w, [n, v]] of Object.entries(want)) expect([totals(w).sessions, totals(w).gross]).toEqual([n, v])
  })
  it('paying today (6–12 Dec, Wave 7 D2): commission 2,795.00 (own website 0%), fee 969.25, refunds 320.00 (2), net 34,685.75', () => {
    expect(totals('2026-12-06')).toMatchObject({ commission: 279500, paymentFee: 96925, refunds: 32000, refundCount: 2, nabdiInvoice: 0, net: 3468575 })
  })
  it('refunds come off the week they were sent: 500.00 (15 Nov) and 410.00 (22 Nov)', () => {
    expect(totals('2026-11-15').refunds).toBe(50000)
    expect(totals('2026-11-22').refunds).toBe(41000)
  })
  it('Jumada II Nabdi pay-at-clinic money → 1,265.00, issued Sun 4 Rajab, off the week paid Sun 11 Rajab', () => {
    expect(nabdiInvoiceAmount(payments, { y: 1448, m: 6 })).toBe(126500)
    expect(nabdiInvoiceSchedule({ y: 1448, m: 6 })).toEqual({ issuedOn: '2026-12-13', deductWeek: '2026-12-13', payday: '2026-12-20' })
    expect(nabdiInvoices[0]).toMatchObject({ id: 'NB-INV-1448-06', amountHalalas: 126500, deductWeek: '2026-12-13' })
    const w1 = totals('2026-12-13')
    expect(w1.nabdiInvoice).toBe(126500)
    expect(w1.net).toBe(w1.netBeforeInvoice - 126500)
  })
  it('held money is computed (paid online, not confirmed yet)', () => {
    const held = heldTotal(lines)
    expect(held.amount).toBeGreaterThan(0)
    expect(held.count).toBe(lines.filter((l) => !l.confirmedAt && l.amountHalalas > l.refundedHalalas).length)
  })
})

describe('invoices, credit notes, ids', () => {
  it('review S2: one sequential counter in issue order (no gaps, never back-dated); the case gets 02418 (D9)', () => {
    const sorted = [...invoices].sort((a, b) => a.id.localeCompare(b.id))
    for (let i = 1; i < sorted.length; i++) {
      expect(Number(sorted[i].id.slice(-5))).toBe(Number(sorted[i - 1].id.slice(-5)) + 1)
      expect(Date.parse(sorted[i].issuedAt)).toBeGreaterThanOrEqual(Date.parse(sorted[i - 1].issuedAt))
    }
    const ids = invoices.map((i) => i.id)
    expect(sorted.at(-1).id).toBe('INV-1448-02417')
    expect(invoices).toHaveLength(payments.filter((p) => p.status === 'paid').length)
    expect(nextDocNo(ids, 'INV', 1448, 5)).toBe('INV-1448-02418')
    expect(invoices.find((i) => i.id === 'INV-1448-02364')).toMatchObject({ status: 'partly-refunded', refundedHalalas: 10000 }) // Fahd
    expect(invoices.find((i) => i.id === 'INV-1448-02345').totalHalalas).toBe(15000) // Munira (RQ-0001)
  })
  it('CN and RF ids', () => {
    expect(isDocNo('CN-1448-00007', 'CN')).toBe(true)
    expect(nextSeqNo(refunds, 'RF')).toBe('RF-0008')
  })
})

describe('statements', () => {
  it('default periods for 13 Dec 2026 (4 Rajab 1448)', () => {
    expect(statementRange('weekly', '2026-12-13')).toMatchObject({ from: '2026-12-06', to: '2026-12-12' })
    expect(statementRange('monthly', '2026-12-13')).toMatchObject({ from: '2026-11-11', to: '2026-12-09', period: { kind: 'hijri-month', y: 1448, m: 6 } })
    expect(statementRange('vat', '2026-12-13')).toMatchObject({ from: '2026-10-01', to: '2026-12-13' })
    expect(statementRange('annual', '2026-12-13')).toMatchObject({ from: '2026-01-01' })
  })
  it('range rules: required, from ≤ to, not in the future, ≤ 366 days', () => {
    expect(rangeError('', '2026-12-01', '2026-12-13')).toBe('rangeRequired')
    expect(rangeError('2026-12-10', '2026-12-01', '2026-12-13')).toBe('invalidRange')
    expect(rangeError('2026-12-01', '2026-12-14', '2026-12-13')).toBe('futureRange')
    expect(rangeError('2025-01-01', '2026-12-01', '2026-12-13')).toBe('tooLong')
    expect(rangeError('2026-01-01', '2026-12-13', '2026-12-13')).toBeNull()
  })
  it('revenue by service and channel is computed; bars are value / max', () => {
    const r = revenueFor(payments, seed('services'), statementRange('monthly', '2026-12-13'))
    expect(r.total).toBeGreaterThan(0)
    expect(Math.max(...r.byChannel.map((x) => x.ratio))).toBe(1)
    expect(r.byChannel.reduce((s, x) => s + x.amount, 0)).toBe(r.total)
  })
})
