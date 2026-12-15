// Wave 5 review — server fixes (B1, S1–S12, Q3–Q5). Same harness as wave5-routes.test.js: scratch store (PP_DATA_DIR),
// mocked Next request APIs, role from the mocked `pp_as` cookie (admin → u-sarah, accountant → u-abdulaziz); a null
// role signs in as settings.currentUserId (used for the branch-scoped admin u-turki, Naseem).
import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const env = vi.hoisted(() => ({ role: 'admin' }))
process.env.PP_DATA_DIR = mkdtempSync(path.join(os.tmpdir(), 'pp-w5r-'))

vi.mock('server-only', () => ({}))
vi.mock('next/server', () => ({ connection: async () => {} }))
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: (k) => (k === 'pp_as' && env.role ? { value: env.role } : undefined) }),
}))
vi.mock('next-intl/server', () => ({ getLocale: async () => 'en' }))
vi.mock('@/i18n/navigation', () => ({
  redirect: ({ href, locale }) => {
    throw Object.assign(new Error('REDIRECT'), { href, locale })
  },
}))

const { resetStore, readCollection, updateCollection, withStoreLock } = await import('@/lib/server/store')
const { getSession } = await import('@/lib/server/session')
const FIN = await import('@/lib/server/finance')
const REV = await import('@/lib/server/reviews')
const MONEY = await import('@/lib/server/money')
const { csvCell } = await import('@/lib/csv')
const { personalDataIn, replyError } = await import('@/lib/domain/reviews')
const { breakdown, ratesOf } = await import('@/lib/domain/commission')

const NAMES = [
  'finance/refund', 'finance/refund-done', 'finance/approve-refund', 'bookings/check-in', 'bookings/no-show', 'bookings/pay-simulate', 'bookings/case-cancel-rest',
  'reviews/reply', 'reviews/edit-reply', 'reviews/delete-reply', 'reviews/report', 'reviews/withdraw-report', 'reviews/nabdi-decide',
]
const routes = {}
for (const n of NAMES) {
  const [m, a] = n.split('/')
  routes[n] = (await import(`@/app/api/actions/${m}/${a}/route.js`)).POST
}
const statementGET = (await import('@/app/api/actions/finance/statement/route.js')).GET
const HOST = 'localhost:3400'
const NOW = '2026-12-13T10:40:00+03:00'
async function call(name, body, { role = 'admin' } = {}) {
  env.role = role
  const req = new Request(`http://${HOST}/api/actions/${name}`, { method: 'POST', headers: { 'content-type': 'application/json', host: HOST }, body: JSON.stringify(body) })
  const res = await routes[name](req)
  return { status: res.status, json: await res.json() }
}
async function sessionAs(role) {
  env.role = role
  return getSession()
}
const all = (c) => readCollection(c)
const payOf = async (f) => (await all('payments')).find(f)
const collecting = async (role = 'admin') => (await FIN.settlementsTab(await sessionAs(role))).kpis.collecting
/** Every line of a week's settlement detail (all pages). */
async function weekLinesOf(week) {
  const s = await sessionAs('admin')
  const first = await FIN.settlementDetail(s, week)
  const rows = [...first.lines.rows]
  for (let page = 2; page <= first.lines.pages; page++) rows.push(...(await FIN.settlementDetail(s, week, { page })).lines.rows)
  return rows
}
/** A case session booking today for NB-C-2207's patient (the front desk would make it with `caseId`). */
async function caseBooking(id, serviceId, code) {
  await updateCollection('bookings', (rows) => [...rows, {
    id, branchId: 'aziziyah', requestId: null, patientId: 'p-211507', doctorId: 'u-khalid', clinicId: null, serviceId, service: null, durationMin: 45,
    startsAt: '2026-12-13T12:00:00+03:00', priceHalalas: 0, channel: 'nabdi', payment: 'online', status: 'confirmed', unscheduled: false,
    checkInCode: code, checkedInAt: null, sessionStartedAt: null, finishedAt: null, room: null, noShowAt: null, disputeUntil: null,
    cancelledAt: null, rescheduledFrom: null, note: { patient: null, doctor: null }, caseId: 'NB-C-2207', createdAt: NOW, requestedAt: null, activity: [],
  }])
}
const payCase = () => call('bookings/pay-simulate', { caseId: 'NB-C-2207', method: 'mada' })

beforeEach(async () => {
  await resetStore()
})
afterAll(async () => {
  await resetStore()
  rmSync(process.env.PP_DATA_DIR, { recursive: true, force: true })
})

describe('B1: money refunded while HELD is never paid out', () => {
  it('reviewer repro: refund 50.00 of the held 150.00 own-website line, check in → the week settles 100.00 (fee 2.50 + VAT 0.38, earn 97.12)', async () => {
    const p = await payOf((x) => x.bookingId === 'NB-B-4564' && x.status === 'paid')
    expect(p).toMatchObject({ amountHalalas: 15000, channel: 'online', confirmedAt: null })
    const before = await collecting()
    const r = await call('finance/refund', { invoiceId: p.invoiceId, kind: 'partial', amountHalalas: 5000, reason: 'partly-delivered' })
    expect(r.json.effect).toMatchObject({ heldPart: 5000, settledPart: 0, providerCost: 0, feeKept: 0 })
    expect((await payOf((x) => x.id === p.id)).heldRefundedHalalas).toBe(5000)
    expect((await call('bookings/check-in', { id: 'NB-B-4564', code: '163203' })).status).toBe(200)
    const line = (await weekLinesOf('2026-12-13')).find((l) => l.paymentId === p.id)
    expect(line).toMatchObject({ amountHalalas: 10000, paidHalalas: 15000, heldRefundedHalalas: 5000, commission: 0, paymentFee: 250, paymentFeeVat: 38, earn: 9712, state: 'partly-refunded' })
    const after = await collecting()
    expect(after.sessions - before.sessions).toBe(1)
    expect(after.gross - before.gross).toBe(10000)
    expect(after.paymentFee - before.paymentFee).toBe(250)
    expect(after.paymentFeeVat - before.paymentFeeVat).toBe(38)
    expect(after.net - before.net).toBe(9712)
  })
  it('a line refunded in full while held is never confirmed or settled', async () => {
    const p = await payOf((x) => x.bookingId === 'NB-B-4566' && x.status === 'paid')
    const before = await collecting()
    expect((await call('finance/refund', { invoiceId: p.invoiceId, kind: 'full', reason: 'not-done' })).status).toBe(200)
    expect((await call('bookings/check-in', { id: 'NB-B-4566', code: '170631' })).status).toBe(200)
    expect((await payOf((x) => x.id === p.id)).confirmedAt).toBeNull()
    const after = await collecting()
    expect([after.sessions, after.gross]).toEqual([before.sessions, before.gross])
  })
  it('case-plan lines: a held refund leaves the remainder; the confirmed session settles on it', async () => {
    await payCase()
    const p = await payOf((x) => x.caseId === 'NB-C-2207' && x.status === 'paid')
    // 250.00 back from the last lines: ortho follow-up #11 (150.00) in full, #10 100.00 of 150.00.
    const r = await call('finance/refund', { invoiceId: p.invoiceId, kind: 'partial', amountHalalas: 25000, reason: 'partly-delivered' })
    expect(r.json.effect).toMatchObject({ heldPart: 25000, providerCost: 0 })
    await caseBooking('NB-B-9101', 'svc-ortho-follow', '611201')
    expect((await call('bookings/check-in', { id: 'NB-B-9101', code: '611201' })).status).toBe(200)
    const lines = (await payOf((x) => x.id === p.id)).lines
    expect(lines.find((l) => l.no === 10)).toMatchObject({ heldRefundedHalalas: 10000, settleWeek: '2026-12-13' })
    expect(lines.find((l) => l.no === 11).confirmedAt).toBeNull()
    const line = (await weekLinesOf('2026-12-13')).find((l) => l.paymentId === p.id)
    expect(line).toMatchObject({ no: 10, amountHalalas: 5000, commission: 500, commissionVat: 75, paymentFee: 125, paymentFeeVat: 19, earn: 4281 })
  })
})

describe('S1 / Q2: case sessions become due at check-in; the rest of a plan can be cancelled', () => {
  it('check-in of a case session confirms that session only (held − 180.00, due + 180.00); no-show confirms nothing', async () => {
    await payCase()
    // v1.1 §6a.2: unscheduled case-plan sessions sit in «prepaid» (session ahead), not in «held».
    const heldBefore = (await FIN.settlementsTab(await sessionAs('admin'))).kpis.prepaid.amount
    const before = await collecting()
    await caseBooking('NB-B-9102', 'svc-pt-knee', '611202')
    expect((await call('bookings/check-in', { id: 'NB-B-9102', code: '611202' })).status).toBe(200)
    const p = await payOf((x) => x.caseId === 'NB-C-2207' && x.status === 'paid')
    expect(p.lines.filter((l) => l.confirmedAt).map((l) => l.no)).toEqual([1])
    const t = await FIN.settlementsTab(await sessionAs('admin'))
    expect(heldBefore - t.kpis.prepaid.amount).toBe(18000)
    expect(t.kpis.collecting.gross - before.gross).toBe(18000)
    // A session booking marked no-show keeps its money held.
    await caseBooking('NB-B-9103', 'svc-pt-knee', '611203')
    await updateCollection('bookings', (rows) => rows.map((b) => (b.id === 'NB-B-9103' ? { ...b, startsAt: '2026-12-13T09:00:00+03:00' } : b)))
    expect((await call('bookings/no-show', { id: 'NB-B-9103' })).status).toBe(200)
    expect((await payOf((x) => x.id === p.id)).lines.filter((l) => l.confirmedAt)).toHaveLength(1)
  })
  it('case-cancel-rest refunds every unused session (held → costs 0) with a credit note; then nothingLeft', async () => {
    await payCase()
    await caseBooking('NB-B-9104', 'svc-pt-knee', '611204')
    await call('bookings/check-in', { id: 'NB-B-9104', code: '611204' })
    const r = await call('bookings/case-cancel-rest', { caseId: 'NB-C-2207' })
    expect(r.status).toBe(200)
    expect(r.json.refund).toMatchObject({ amountHalalas: 259000 - 18000, invoiceId: 'INV-1448-02418' })
    expect(r.json.effect).toMatchObject({ heldPart: 241000, settledPart: 0, providerCost: 0 })
    expect(r.json.creditNote).toMatchObject({ invoiceId: 'INV-1448-02418', amountHalalas: 241000 })
    expect(r.json.invoice.status).toBe('partly-refunded')
    expect((await call('bookings/case-cancel-rest', { caseId: 'NB-C-2207' })).json.error).toBe('nothingLeft')
  })
})

describe('S2 / S3: invoices issued when the money is taken, in one sequential counter', () => {
  it('the case paid now gets INV-1448-02418 issued now (never back-dated)', async () => {
    const r = await payCase()
    expect(r.json.invoice).toMatchObject({ id: 'INV-1448-02418', issuedAt: NOW })
  })
  it('a prepaid visit gets its held row + invoice when the money is taken; a cancel before done → RF + credit note, cost 0', async () => {
    const visit = { id: 'NB-HV-9901', branchId: 'aziziyah', patientId: 'p-215003', serviceId: 'svc-hhc-sample', channel: 'nabdi', payment: 'online', paid: true, priceHalalas: 15000, planId: 'CP-0112', sessionNo: 13 }
    const row = await withStoreLock(() => MONEY.takeVisitPayment(visit, NOW))
    expect(row).toMatchObject({ status: 'paid', confirmedAt: null, paidAt: NOW, invoiceId: 'INV-1448-02418' })
    expect((await all('invoices')).find((i) => i.id === row.invoiceId).issuedAt).toBe(NOW)
    expect(await withStoreLock(() => MONEY.takeVisitPayment(visit, NOW))).toMatchObject({ id: row.id }) // idempotent
    const out = await withStoreLock(() => MONEY.refundVisitPayment(visit.id, { now: NOW, reason: 'cancelled-by-us' }))
    expect(out.effect).toMatchObject({ heldPart: 15000, providerCost: 0 })
    expect(out.creditNote).toMatchObject({ invoiceId: row.invoiceId, amountHalalas: 15000 })
  })
  it('N8: the credit note that closes an invoice takes the rest of its VAT', async () => {
    const p = await payOf((x) => x.bookingId === 'NB-B-4564' && x.status === 'paid')
    await call('finance/refund', { invoiceId: p.invoiceId, kind: 'partial', amountHalalas: 10000, reason: 'partly-delivered' })
    await call('finance/refund', { invoiceId: p.invoiceId, kind: 'full', reason: 'not-done' })
    const inv = (await all('invoices')).find((i) => i.id === p.invoiceId)
    const cns = (await all('creditNotes')).filter((c) => c.invoiceId === inv.id)
    expect(cns.reduce((n, c) => n + c.vatHalalas, 0)).toBe(inv.vatHalalas)
  })
})

describe('S4: CSV numbers stay numbers', () => {
  it('csvCell: a plain negative number is a value; real formula starts are still escaped', () => {
    expect(csvCell('-500.00')).toBe('-500.00')
    expect(csvCell(-65.22)).toBe('-65.22')
    expect(csvCell('=1+1')).toBe(`"'=1+1"`)
    expect(csvCell('-2+3+cmd')).toBe(`"'-2+3+cmd"`)
    expect(csvCell('+966')).toBe(`"'+966"`)
    expect(csvCell('@x')).toBe(`"'@x"`)
  })
  it('the VAT CSV writes credit notes as negative numbers (no quote, no apostrophe)', async () => {
    const res = await (env.role = 'admin', statementGET(new Request(`http://${HOST}/api/actions/finance/statement?locale=en&type=vat&format=csv`, { headers: { host: HOST } })))
    const text = await res.text()
    expect(text).toMatch(/CN-1448-00001,INV-1448-01361,18 Nov 2026,-500,-65\.22/)
    expect(text).not.toMatch(/'-\d/)
  })
})

describe('S5: Reviews actions return the cleaned client shape', () => {
  it('reply / edit / delete / report / withdraw / nabdi-decide never leak patient or payment ids', async () => {
    const outs = [
      await call('reviews/reply', { id: 'RV-1048', text: 'الله يعافيك، نتشرف فيك' }),
      await call('reviews/edit-reply', { id: 'RV-1048', text: 'الله يعافيك ويسعدك' }),
      await call('reviews/delete-reply', { id: 'RV-1048' }),
      await call('reviews/report', { id: 'RV-1047', reason: 'spam' }),
      await call('reviews/withdraw-report', { id: 'RV-1047' }),
      await call('reviews/report', { id: 'RV-1047', reason: 'spam' }),
      await call('reviews/nabdi-decide', { id: 'RV-1047', outcome: 'declined' }),
      await call('reviews/edit-reply', { id: 'RV-1046', text: 'شكرًا لك مرة ثانية' }, { role: 'doctor' }),
    ]
    for (const o of outs) {
      expect(o.status).toBe(200)
      const json = JSON.stringify(o.json)
      expect(json).not.toMatch(/patientId|NB-P-\d|phoneMasked|nabdiCode/)
      expect(o.json.review).toHaveProperty('reviewer')
      expect(o.json.review).toHaveProperty('can')
    }
  })
  it('N10: no reply edits on a removed (hidden) review', async () => {
    await call('reviews/nabdi-decide', { id: 'RV-1044', outcome: 'removed' })
    const r = await readCollection('reviews')
    const hidden = r.find((x) => x.id === 'RV-1044')
    expect(hidden.hidden).toBe(true)
    if (hidden.reply) expect((await call('reviews/edit-reply', { id: 'RV-1044', text: 'تعديل' })).json.error).toBe('hidden')
  })
})

describe('S6 / Q4: branch-scoped admins see only their branches; the whole hospital only for full admins + accountants', () => {
  const asTurki = async () => {
    await updateCollection('settings', (s) => ({ ...s, currentUserId: 'u-turki' }))
    return sessionAs(null)
  }
  it('full admin and accountant: whole-hospital net 34,122.38 + bank; Naseem admin: their branch only, no bank, no other refunds', async () => {
    for (const role of ['admin', 'accountant']) {
      const t = await FIN.settlementsTab(await sessionAs(role))
      expect(t.kpis.payingToday).toMatchObject({ net: 3412238, scope: 'org' })
      expect(t.bank).not.toBeNull()
      expect(t.orgWide).toBe(true)
    }
    const s = await asTurki()
    expect(s.user.id).toBe('u-turki')
    const t = await FIN.settlementsTab(s)
    expect(t).toMatchObject({ orgWide: false, scopedUser: true, bank: null })
    expect(t.kpis.payingToday).toMatchObject({ scope: 'branches', gross: 0, net: 0 })
    expect(t.kpis.payingToday.transfer.bank).toBeNull()
    expect(t.kpis.refunds30).toMatchObject({ amount: 0, count: 0 })
    expect(t.kpis.held.amount).toBe(0)
    expect(t.kpis.prepaid.amount).toBe(0)
    const d = await FIN.settlementDetail(s, '2026-12-06')
    expect(d.refunds).toEqual([])
    expect(d.lines.total).toBe(0)
    expect(d.bank).toBeNull()
    const sum = await FIN.financeSummary(s)
    expect(sum).toMatchObject({ scope: 'branches', held: { amount: 0 }, prepaid: { amount: 0 } })
    expect(sum.payingToday?.ref ?? null).toBeNull()
  })
})

describe('S7 / S8 / S9 / Q5: week shape, contract rates, summaries, monthly Nabdi invoices', () => {
  it('S7: the collecting week carries the Nabdi invoice as its own deduction; the columns add up', async () => {
    const w = await collecting()
    expect(w.deductions).toEqual({
      commission: w.commission, commissionVat: w.commissionVat, commissionWithVat: w.commission + w.commissionVat,
      paymentFee: w.paymentFee, paymentFeeVat: w.paymentFeeVat, paymentFeeWithVat: w.paymentFee + w.paymentFeeVat, refunds: w.refunds, nabdiInvoice: 145475,
    })
    expect(w.gross - w.commission - w.commissionVat - w.paymentFee - w.paymentFeeVat - w.refunds - w.nabdiInvoice).toBe(w.net)
    // WeekTable (lead decision 3): commission / fee columns incl. VAT still add up to the net
    expect(w.gross - w.deductions.commissionWithVat - w.deductions.paymentFeeWithVat - w.refunds - w.nabdiInvoice).toBe(w.net)
  })
  it('S8: the rates come from the org contract (a contract change moves the money, not just the labels)', async () => {
    expect(ratesOf({ nabdi: 0.12, nabdiPayAtClinic: 0.08, online: 0, walkin: 0, paymentFee: 0.02 })).toEqual({ commission: { nabdi: 0.12, online: 0, walkin: 0 }, nabdiPayAtClinic: 0.08, paymentFee: 0.02 })
    expect(breakdown(10000, { channel: 'nabdi', payment: 'online', rates: ratesOf({ nabdi: 0.12, paymentFee: 0.02 }) })).toMatchObject({ commission: 1200, paymentFee: 200 })
    const base = (await FIN.settlementsTab(await sessionAs('admin'))).kpis.payingToday
    await updateCollection('org', (o) => ({ ...o, commission: { ...o.commission, nabdi: 0.12 } }))
    const next = (await FIN.settlementsTab(await sessionAs('admin'))).kpis.payingToday
    expect(next.commission).toBeGreaterThan(base.commission)
    const inv = await FIN.invoiceDetail(await sessionAs('admin'), (await payOf((x) => x.bookingId === 'NB-B-4564' && x.status === 'paid')).invoiceId)
    expect(inv.payment.rates).toEqual({ commission: 0, paymentFee: 0.025 })
  })
  it('S9: financeSummary has refunds 30 days, open requests and the Nabdi invoice by its due / paid state', async () => {
    const sum = await FIN.financeSummary(await sessionAs('admin'))
    expect(sum).toMatchObject({ scope: 'org', refunds30: { amount: 122850, count: 4 }, awaitingRequests: 1 })
    expect(sum).toMatchObject({ held: { amount: 63000, count: 4 }, prepaid: { amount: 3486000, count: 180 } })
    expect(sum.nabdiInvoice).toMatchObject({ id: 'NB-INV-1448-06', amountHalalas: 145475, commissionHalalas: 126500, vatHalalas: 18975, payday: '2026-12-20', status: 'due' })
  })
  it('S9 / Q3: reviewSummary has the reply rate + average reply time; a late reply is allowed and marked late', async () => {
    const r = await REV.reviewSummary(await sessionAs('admin'))
    expect(r).toMatchObject({ replyRatePct: 92, avgReplyHours: 5 })
    expect(r.live).toHaveProperty('replyRatePct')
    await updateCollection('reviews', (rows) => rows.map((x) => (x.id === 'RV-1048' ? { ...x, createdAt: '2026-12-10T09:00:00+03:00', replyDueAt: '2026-12-12T09:00:00+03:00' } : x)))
    const out = await call('reviews/reply', { id: 'RV-1048', text: 'نعتذر عن التأخير، شكرًا لك' })
    expect(out.status).toBe(200)
    expect(out.json.review.reply.late).toBe(true)
    expect((await REV.reviewSummary(await sessionAs('admin'))).live.late).toBeGreaterThanOrEqual(1)
  })
  it('Q5: monthly Nabdi invoices are generated for every completed month (Jumada II only has pay-at-clinic Nabdi money)', async () => {
    const st = await FIN.statementData(await sessionAs('admin'), { type: 'nabdi-invoice', from: '2026-10-01', to: '2026-12-13' })
    expect(st.nabdiInvoices.map((n) => [n.id, n.amountHalalas, n.deductWeek, n.status])).toEqual([['NB-INV-1448-06', 145475, '2026-12-13', 'due']])
  })
})

describe('S10 / S11: statements by the money date', () => {
  it('S10: the VAT report counts credit notes by their own issue date', async () => {
    const s = await sessionAs('admin')
    const nov = await FIN.statementData(s, { type: 'vat', from: '2026-11-01', to: '2026-11-17' })
    expect(nov.creditNotes).toEqual([]) // CN-1448-00001 was issued 18 Nov for a 1 Nov invoice
    const wide = await FIN.statementData(s, { type: 'vat', from: '2026-11-01', to: '2026-11-30' })
    expect(wide.creditNotes.map((c) => c.id)).toEqual(['CN-1448-00001', 'CN-1448-00002'])
  })
  it('S11: two consecutive monthly statements never count a boundary week twice; annual months add up to the year', async () => {
    const s = await sessionAs('admin')
    const a = await FIN.statementData(s, { type: 'monthly', from: '2026-11-11', to: '2026-12-09' })
    const b = await FIN.statementData(s, { type: 'monthly', from: '2026-12-10', to: '2026-12-13' })
    const both = await FIN.statementData(s, { type: 'monthly', from: '2026-11-11', to: '2026-12-13' })
    expect(a.totals.gross + b.totals.gross).toBe(both.totals.gross)
    expect(a.totals.sessions + b.totals.sessions).toBe(both.totals.sessions)
    expect(a.weeks.at(-1)).toMatchObject({ week: '2026-12-06', clipped: true })
    const year = await FIN.statementData(s, { type: 'annual', from: '2026-01-01', to: '2026-12-13' })
    const novDec = await FIN.statementData(s, { type: 'monthly', from: '2026-11-01', to: '2026-12-13' })
    expect(year.months.reduce((n, m) => n + m.gross, 0)).toBe(novDec.totals.gross)
  })
})

describe('S12: the reply check catches personal data in every spelling', () => {
  it.each([
    ['۰۵۰۱۲۳۴۵۶۷', 'phone'], ['٠٥٠١٢٣٤٥٦٧', 'phone'], ['كلمنا على 501234567', 'phone'], ['966501234567', 'phone'], ['+966 50 123 4567', 'phone'],
    ['a [at] gmail dot com', 'email'], ['salma at gmail dot com', 'email'], ['salma ات gmail دوت com', 'email'], ['x(at)y(dot)sa', 'email'], ['me@x.sa', 'email'],
    ['هويتي 1012345678', 'nationalId'], ['إقامة ٢٣٤٥٦٧٨٩٠١', 'nationalId'],
  ])('%s → %s', (text, kind) => {
    expect(personalDataIn(text)).toBe(kind)
    expect(replyError(text)).toBe('personalData')
  })
  it('plain thanks are fine', () => {
    for (const t of ['الله يعافيك، نتشرف فيك دايم', 'Thanks a lot, see you at the clinic', 'خصم 15% على الجلسة الجاية', 'we are at your service']) expect(personalDataIn(t)).toBeNull()
  })
})

describe('N11 / N12: request reason + refund reaches «رجعت»', () => {
  it('approve uses the request reason; the dev refund-done step moves a refund to done', async () => {
    await updateCollection('refundRequests', (rows) => rows.map((r) => (r.id === 'RQ-0001' ? { ...r, reason: 'partly-delivered' } : r)))
    const a = await call('finance/approve-refund', { requestId: 'RQ-0001' })
    expect(a.json.refund).toMatchObject({ reason: 'partly-delivered', requestId: 'RQ-0001' })
    const rf = (await all('refunds')).find((r) => r.status === 'refunding')
    expect((await call('finance/refund-done', { refundId: rf.id })).json.refund).toMatchObject({ status: 'done', doneAt: NOW })
    expect((await call('finance/refund-done', { refundId: rf.id })).json.error).toBe('wrongStatus')
  })
})
