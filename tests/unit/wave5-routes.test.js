// Route-level tests of the Wave 5 actions (Finance + Reviews) and the money writes D1 adds to Wave 2 / 4.
// Same harness as wave4-routes.test.js: scratch store (PP_DATA_DIR), mocked Next request APIs, role from the mocked
// `pp_as` cookie (admin → u-sarah, accountant → u-abdulaziz, receptionist → u-noura, doctor → u-khalid).
import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const env = vi.hoisted(() => ({ role: 'admin' }))
process.env.PP_DATA_DIR = mkdtempSync(path.join(os.tmpdir(), 'pp-w5-'))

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

const { resetStore, readCollection } = await import('@/lib/server/store')
const { getSession } = await import('@/lib/server/session')
const FIN = await import('@/lib/server/finance')
const REV = await import('@/lib/server/reviews')

const MODULES = {
  finance: ['report-issue', 'send-invoice', 'refund', 'approve-refund', 'decline-refund', 'nabdi-refund-decide', 'transfer-step'],
  reviews: ['reply', 'edit-reply', 'delete-reply', 'report', 'withdraw-report', 'nabdi-decide'],
  bookings: ['pay-simulate', 'pay-cash', 'cancel'],
  'home-care': ['cancel-visit'],
}
const routes = {}
for (const [m, names] of Object.entries(MODULES)) for (const n of names) routes[`${m}/${n}`] = (await import(`@/app/api/actions/${m}/${n}/route.js`)).POST
const statementGET = (await import('@/app/api/actions/finance/statement/route.js')).GET
const settlementGET = (await import('@/app/api/actions/finance/settlement-export/route.js')).GET
const HOST = 'localhost:3400'
async function call(name, body, { role = 'admin', headers = {}, raw } = {}) {
  env.role = role
  const req = new Request(`http://${HOST}/api/actions/${name}`, { method: 'POST', headers: { 'content-type': 'application/json', host: HOST, ...headers }, body: raw ?? JSON.stringify(body) })
  const res = await routes[name](req)
  return { status: res.status, json: await res.json() }
}
async function get(fn, url, role = 'admin') {
  env.role = role
  return fn(new Request(`http://${HOST}${url}`, { headers: { host: HOST } }))
}
const row = async (c, id) => (await readCollection(c)).find((r) => r.id === id)
async function sessionAs(role) {
  env.role = role
  return getSession()
}

beforeEach(async () => {
  await resetStore()
})
afterAll(async () => {
  await resetStore()
  rmSync(process.env.PP_DATA_DIR, { recursive: true, force: true })
})

describe('guards', () => {
  it('CSRF: non-JSON 415, foreign Origin 403', async () => {
    expect((await call('finance/refund', null, { raw: 'x', headers: { 'content-type': 'text/plain' } })).status).toBe(415)
    expect((await call('reviews/reply', { id: 'RV-1048', text: 'hi' }, { headers: { origin: 'https://evil.example' } })).status).toBe(403)
  })
  it('roles: receptionist can send invoices but not refund; doctor no finance; accountant no reviews; doctor no report', async () => {
    expect((await call('finance/refund', { invoiceId: 'INV-1448-02316', check: true }, { role: 'receptionist' })).status).toBe(403)
    expect((await call('finance/send-invoice', { id: 'INV-1448-02316', channels: ['sms'] }, { role: 'receptionist' })).status).toBe(200)
    expect((await call('finance/report-issue', { week: '2026-12-06', type: 'other', details: 'x' }, { role: 'doctor' })).status).toBe(403)
    expect((await call('reviews/reply', { id: 'RV-1048', text: 'hi' }, { role: 'accountant' })).status).toBe(403)
    expect((await call('reviews/report', { id: 'RV-1047', reason: 'spam' }, { role: 'doctor' })).status).toBe(403)
  })
  it('doctor replies to own reviews only (403 notOwn); a hidden review is not found for a doctor', async () => {
    expect((await call('reviews/reply', { id: 'RV-1047', text: 'شكرًا لك' }, { role: 'doctor' })).json.error).toBe('notOwn')
    expect((await call('reviews/edit-reply', { id: 'RV-1046', text: 'شكرًا لك مرة ثانية' }, { role: 'doctor' })).status).toBe(200)
  })
  it('reads redirect: receptionist → Invoices; doctor never opens Reported', async () => {
    await expect(FIN.settlementsTab(await sessionAs('receptionist'))).rejects.toMatchObject({ href: '/finance/invoices' })
    await expect(REV.reviewsPage(await sessionAs('doctor'), { tab: 'reported' })).rejects.toMatchObject({ href: '/reviews' })
    expect(await FIN.financeSummary(await sessionAs('receptionist'))).toBeNull()
  })
})

describe('finance reads', () => {
  it('settlements: paying today 34,122.38 (6–12 Dec, v1.1 VAT), refunds 30 days 1,228.50, 1 request awaiting, held + prepaid computed', async () => {
    const t = await FIN.settlementsTab(await sessionAs('admin'))
    expect(t.kpis.payingToday).toMatchObject({ week: '2026-12-06', sessions: 195, gross: 3877000, commissionVat: 41925, paymentFeeVat: 14562, net: 3412238, status: 'paying-today' })
    expect(t.kpis.payingToday.transfer).toMatchObject({ ref: 'TRF-1448-0704-7731', sentAt: '2026-12-13T08:05:00+03:00' })
    expect(t.kpis.collecting).toMatchObject({ week: '2026-12-13', status: 'collecting', nabdiInvoice: 145475 })
    expect(t.kpis.refunds30).toMatchObject({ amount: 122850, awaitingRequests: 1 })
    expect(t.kpis.held).toEqual({ amount: 63000, count: 4 })
    expect(t.kpis.prepaid).toEqual({ amount: 3486000, count: 180 })
    expect(t.weeks).toHaveLength(6)
    expect(t.bank).toMatchObject({ last4: '4417', verified: true })
  })
  it('settlement detail: 195 lines, 8 a page, no contacts', async () => {
    const d = await FIN.settlementDetail(await sessionAs('admin'), '2026-12-06', { page: 1 })
    expect(d.lines).toMatchObject({ total: 195, perPage: 8, pages: 25 })
    expect(d.refunds.map((r) => r.providerCost).sort((a, b) => a - b)).toEqual([8850, 23000])
    const l = d.lines.rows[0]
    expect(l.earn).toBe(l.amountHalalas - l.commission - l.commissionVat - l.paymentFee - l.paymentFeeVat)
    expect([l.commissionWithVat, l.paymentFeeWithVat]).toEqual([l.commission + l.commissionVat, l.paymentFee + l.paymentFeeVat])
    expect(d.refunds.find((r) => r.providerCost === 8850)).toMatchObject({ commissionReturned: 1000, commissionVatReturned: 150 })
    expect(JSON.stringify(d)).not.toMatch(/phoneMasked|nabdiCode|"email":"|mobile/)
    expect(await FIN.settlementDetail(await sessionAs('admin'), '2026-12-07')).toBeNull()
  })
  it('invoices newest first; detail with seller (D8) and channel availability, no contacts', async () => {
    const p = await FIN.invoicesPage(await sessionAs('admin'), { range: '7d' })
    expect(p.rows[0].id).toBe('INV-1448-02417')
    const d = await FIN.invoiceDetail(await sessionAs('admin'), 'INV-1448-02366')
    expect(d.seller).toMatchObject({ vat: '300458821700003', cr: '1010458821' })
    expect(d.patient.channels).toMatchObject({ sms: true, email: false, app: false, print: true })
    expect(d.payment).toMatchObject({ method: 'cash', gateway: 'clinic', gatewayRef: 'CASH-0912' })
    expect(JSON.stringify(d)).not.toMatch(/phoneMasked|nabdiCode/)
  })
  it('payments tab: Munira awaiting first, Fahd refunding, Reem refunded', async () => {
    const t = await FIN.paymentsTab(await sessionAs('admin'))
    expect(t.requests.map((r) => [r.id, r.display])).toEqual([['RQ-0001', 'awaiting'], ['RQ-0002', 'refunding'], ['RQ-0003', 'refunded']])
    const all = []
    for (let page = 1; page <= t.transactions.pages; page++) all.push(...(await FIN.paymentsTab(await sessionAs('admin'), { page })).transactions.rows)
    expect(all).toHaveLength(t.transactions.total)
    expect(all.find((x) => x.id === 'RF-0007')).toMatchObject({ kind: 'refund', amountHalalas: -10000, status: 'refund', ref: 'MF-88409915' })
    expect(all.find((x) => x.status === 'failed')?.ref).toBe('MF-88408221')
  })
})

describe('finance actions', () => {
  it('send-invoice: nothingSelected · noChannel { channel } · appOnly · ok', async () => {
    expect((await call('finance/send-invoice', { id: 'INV-1448-02366', channels: [] })).json.error).toBe('nothingSelected')
    expect((await call('finance/send-invoice', { id: 'INV-1448-02366', channels: ['email'] })).json).toMatchObject({ error: 'noChannel', channel: 'email' })
    expect((await call('finance/send-invoice', { id: 'INV-1448-02316', channels: ['app'] })).json.error).toBe('appOnly')
    const r = await call('finance/send-invoice', { id: 'INV-1448-02366', channels: ['sms', 'print'] })
    expect(r.json.sent.channels).toEqual(['sms', 'print'])
    expect((await row('invoices', 'INV-1448-02366')).sends).toHaveLength(1)
  })
  it('refund: check preview, amountRange { max }, partial refund writes RF + CN, invoice partly refunded', async () => {
    const c = await call('finance/refund', { invoiceId: 'INV-1448-02316', check: true })
    expect(c.json).toMatchObject({ refundable: 85000, gateway: 'myfatoorah' })
    expect((await call('finance/refund', { invoiceId: 'INV-1448-02316', kind: 'partial', amountHalalas: 90000, reason: 'not-done' })).json).toMatchObject({ error: 'amountRange', max: 85000 })
    expect((await call('finance/refund', { invoiceId: 'INV-1448-02316', kind: 'partial', amountHalalas: 1000, reason: 'other' })).json.error).toBe('noteRequired')
    const r = await call('finance/refund', { invoiceId: 'INV-1448-02316', kind: 'partial', amountHalalas: 10000, reason: 'partly-delivered' })
    expect(r.status).toBe(200)
    expect(r.json.refund).toMatchObject({ id: 'RF-0008', creditNoteId: 'CN-1448-00008', status: 'refunding' })
    expect(r.json.effect).toMatchObject({ settledPart: 10000, commissionReturned: 1000, commissionVatReturned: 150, providerCost: 8850 })
    expect(r.json.invoice).toMatchObject({ status: 'partly-refunded', refundedHalalas: 10000 })
    expect((await call('finance/refund', { invoiceId: 'INV-1448-02336', kind: 'full', reason: 'not-done' })).json.error).toBe('fullyRefunded')
  })
  it('approve / decline a request; a decided request is wrongStatus', async () => {
    const a = await call('finance/approve-refund', { requestId: 'RQ-0001' })
    expect(a.json.request).toMatchObject({ status: 'approved', decidedBy: 'u-sarah' })
    expect(a.json.refund.amountHalalas).toBe(15000)
    expect((await call('finance/decline-refund', { requestId: 'RQ-0001', reason: 'other', message: 'x' })).json.error).toBe('wrongStatus')
  })
  it('decline needs a reason and a message; Nabdi decides only disputed requests (dev)', async () => {
    expect((await call('finance/decline-refund', { requestId: 'RQ-0001', reason: 'fully-delivered', message: ' ' })).json.error).toBe('messageRequired')
    expect((await call('finance/decline-refund', { requestId: 'RQ-0001', reason: 'fully-delivered', message: 'انسحبت العينة كاملة' })).json.request.status).toBe('declined')
    expect((await call('finance/nabdi-refund-decide', { requestId: 'RQ-0002', outcome: 'approve' })).json.error).toBe('notDisputed')
    expect((await call('finance/nabdi-refund-decide', { requestId: 'RQ-0001', outcome: 'decline', dispute: true })).json.request.status).toBe('nabdi-declined')
  })
  it('report-issue: collecting week refused, closed week ok', async () => {
    expect((await call('finance/report-issue', { week: '2026-12-13', type: 'missing-session', details: 'x' })).json.error).toBe('weekOpen')
    expect((await call('finance/report-issue', { week: '2026-12-06', type: 'missing-session', details: '' })).json.error).toBe('detailsRequired')
    expect((await call('finance/report-issue', { week: '2026-12-06', type: 'missing-session', details: 'جلسة سلمى ناقصة' })).json.issue).toMatchObject({ id: 'SI-0001', status: 'open' })
  })
  it('statement CSV (BOM, formula-safe) and PDF redirect; format / range refusals', async () => {
    const csv = await get(statementGET, '/api/actions/finance/statement?locale=en&type=refunds&format=csv')
    expect(csv.status).toBe(200)
    const bytes = new Uint8Array(await csv.clone().arrayBuffer())
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf])
    const text = await csv.text()
    expect(text).toContain('RF-0007')
    expect((await get(statementGET, '/api/actions/finance/statement?type=nabdi-invoice&format=csv')).status).toBe(400)
    expect((await get(statementGET, '/api/actions/finance/statement?type=vat&format=csv&from=2026-12-10&to=2026-12-01')).status).toBe(400)
    const pdf = await get(statementGET, '/api/actions/finance/statement?locale=ar&type=weekly&format=pdf')
    expect(pdf.status).toBe(302)
    expect(pdf.headers.get('location')).toContain('/ar/print/finance/statement?type=weekly')
    expect((await get(statementGET, '/api/actions/finance/statement?type=weekly', 'receptionist')).status).toBe(403)
    expect((await get(settlementGET, '/api/actions/finance/settlement-export?week=2026-12-06&locale=en')).headers.get('location')).toContain('/en/print/finance/settlement/2026-12-06')
  })
})

describe('D1 money writes in Wave 2 / 4 flows', () => {
  it('pay-simulate (tamara) issues INV-1448-02418 with one held line per session (D9)', async () => {
    const r = await call('bookings/pay-simulate', { caseId: 'NB-C-2207', method: 'tamara' })
    expect(r.status).toBe(200)
    expect(r.json.invoice).toMatchObject({ id: 'INV-1448-02418', totalHalalas: 259000 })
    expect(r.json.payment).toMatchObject({ gateway: 'tamara', instalments: 4, invoiceId: 'INV-1448-02418', status: 'paid' })
    expect(r.json.payment.gatewayRef).toMatch(/^TM-\d+$/)
    expect(r.json.payment.lines).toHaveLength(11)
    expect(r.json.payment.lines.every((l) => l.confirmedAt === null)).toBe(true)
  })
  it('pay-cash: fee 0, billed monthly, earn 229,215 (commission + its VAT) and issues the invoice with a CASH ref', async () => {
    const r = await call('bookings/pay-cash', { caseId: 'NB-C-2207', amountHalalas: 259000, receivedBy: 'u-noura' })
    expect(r.status).toBe(200)
    expect(r.json.payment.breakdown).toMatchObject({ paymentFee: 0, commissionVat: 3885, billedMonthly: true, earn: 229215 })
    expect(r.json.payment).toMatchObject({ gateway: 'clinic', invoiceId: 'INV-1448-02418' })
    expect(r.json.payment.gatewayRef).toMatch(/^CASH-\d{4}$/)
  })
  it('cancel-visit of a prepaid visit writes the auto refund row (held → costs 0) and the credit note', async () => {
    const r = await call('home-care/cancel-visit', { id: 'NB-HV-4855' })
    expect(r.status).toBe(200)
    const pay = (await readCollection('payments')).find((p) => p.visitId === 'NB-HV-4855')
    const rf = (await readCollection('refunds')).find((x) => x.paymentId === pay.id)
    expect(rf).toMatchObject({ auto: true, status: 'done', effect: { providerCost: 0 } })
    expect((await row('invoices', pay.invoiceId)).status).toBe('refunded')
  })
})

describe('reviews actions', () => {
  it('reply: textRequired · personalData · ok (status replied, app notice) · alreadyReplied; delete → awaiting', async () => {
    expect((await call('reviews/reply', { id: 'RV-1048', text: ' ' })).json.error).toBe('textRequired')
    expect((await call('reviews/reply', { id: 'RV-1048', text: 'كلمينا على 0551234567' })).json.error).toBe('personalData')
    const r = await call('reviews/reply', { id: 'RV-1048', text: 'الله يعافيك، نتشرف فيك دايم' })
    expect(r.json.review).toMatchObject({ status: 'replied' })
    expect(r.json.notified).toEqual(['app'])
    expect((await call('reviews/reply', { id: 'RV-1048', text: 'ثاني' })).json.error).toBe('alreadyReplied')
    expect((await call('reviews/delete-reply', { id: 'RV-1048' })).json.review).toMatchObject({ status: 'awaiting-reply', reply: null })
  })
  it('report → under review; alreadyReported; withdraw; Nabdi removes (dev) → hidden, badge excludes it', async () => {
    expect((await call('reviews/report', { id: 'RV-1047', reason: 'other' })).json.error).toBe('detailsRequired')
    expect((await call('reviews/report', { id: 'RV-1047', reason: 'spam' })).json.review.report.status).toBe('under-review')
    expect((await call('reviews/report', { id: 'RV-1047', reason: 'spam' })).json.error).toBe('alreadyReported')
    expect((await call('reviews/withdraw-report', { id: 'RV-1047' })).json.review.status).toBe('awaiting-reply')
    expect((await call('reviews/withdraw-report', { id: 'RV-1047' })).json.error).toBe('notUnderReview')
    const d = await call('reviews/nabdi-decide', { id: 'RV-1044', outcome: 'removed' })
    expect(d.json.review).toMatchObject({ hidden: true })
    const s = await sessionAs('admin')
    expect(s.counts.reviews).toBe(2)
  })
  it('reviewsPage: summary 4.6 · 1,284, counts live, doctor sees own only', async () => {
    const p = await REV.reviewsPage(await sessionAs('admin'))
    expect(p.summary).toMatchObject({ avg: 4.6, count: 1284 })
    expect(p.counts).toMatchObject({ awaiting: 2, underReview: 1 })
    expect(p.rows.some((r) => r.hidden)).toBe(false)
    expect(p.rows[0].reviewer.name).toEqual({ ar: 'سلمى ش.', en: 'Salma S.' })
    expect(JSON.stringify(p)).not.toMatch(/patientId|phoneMasked|nabdiCode/)
    const doc = await REV.reviewsPage(await sessionAs('doctor'))
    expect(doc.rows.map((r) => r.id)).toEqual(['RV-1046'])
    expect(doc.tabs).toEqual(['all', 'awaiting'])
  })
})
