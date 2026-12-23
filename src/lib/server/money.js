import 'server-only'
import { readCollection } from './store'
import { patchRow, insertRow } from './booking-actions'
import { toHijri } from '@/lib/dates'
import { vatFromGross } from '@/lib/money'
import { breakdown } from '@/lib/domain/commission'
import { weekStart } from '@/lib/domain/settlement'
import { nextDocNo, nextPaymentNo, nextSeqNo } from '@/lib/domain/ids'
import { etaKeyOf, gatewayOf, invoiceStatus, nextConfirmableLine, normalizeMethod, refundPlan, rowConfirmable } from '@/lib/domain/finance'
import { contractRates } from './contract'

/**
 * Money writes shared by every module (Wave 5, D1 / D9 / D4). Call inside an action handler (under the store lock).
 *
 *   paymentRow(o)                        → a full D1 payments row (same shape as scripts/seed/finance.mjs)
 *   nextGatewayRef(payments, gateway)    → 'MF-…' / 'TM-…' / 'CASH-####' after the highest one stored
 *   issueInvoice(payment, now)           → the ZATCA simplified invoice INV-<Hijri year>-##### of a paid row, issued NOW
 *                                          (review S2: one sequential counter in issue order; issue time = the moment
 *                                          the money is taken); idempotent: a row with invoiceId keeps it
 *   confirmPayment(payment, at)          → the line becomes due in the week of `at` (confirmedAt, settleWeek, weekStart);
 *                                          a line refunded in full is never confirmed (review B1)
 *   confirmBookingPayment(bookingId, at) → confirmPayment on the booking's paid row (check-in / no-show); null if none
 *   confirmCaseSession(booking, at)      → check-in of a case session booking confirms that session's held case line
 *                                          (review S1 / Q2); null when the booking is not a paid case session
 *   refundCaseRest(caseId, o)            → cancel the rest of a case plan: every unconfirmed session refunded (RF + CN)
 *   takeVisitPayment(visit, now)         → a prepaid visit's held row + invoice, written when the money is taken (S3)
 *   refundPayment(payment, amount, o)    → refund RF-#### + credit note CN-<y>-##### + payment / invoice patched
 *   refundBookingPayment(bookingId, o)   → full automatic refund of a paid online booking row (provider cancel)
 *   refundVisitPayment(visitId, o)       → full automatic refund of a prepaid visit row (cancel-visit / not-home / pause)
 */

const INVOICE_WIDTH = 5
const CN_WIDTH = 5

/** A complete payments row (D1). `confirmedAt` set → due in that week (online only). */
export function paymentRow(o) {
  const rates = o.rates
  const channel = o.channel ?? 'nabdi'
  const payment = o.payment === 'clinic' ? 'clinic' : 'online'
  const method = normalizeMethod(o.method ?? (payment === 'clinic' ? 'cash' : 'mada'))
  const status = o.status ?? 'paid'
  const confirmedAt = o.confirmedAt ?? null
  const settleWeek = payment === 'online' && confirmedAt ? weekStart(confirmedAt) : null
  return {
    id: o.id, branchId: o.branchId, source: o.source ?? 'clinic',
    bookingId: o.bookingId ?? null, caseId: o.caseId ?? null, visitId: o.visitId ?? null, planId: o.planId ?? null, sessionNo: o.sessionNo ?? null,
    patientId: o.patientId, doctorId: o.doctorId ?? null, practitionerId: o.practitionerId ?? null, serviceId: o.serviceId ?? null, label: o.label ?? null,
    channel, payment, method, instalments: method === 'tamara' ? 4 : null, gateway: status === 'pending' ? null : gatewayOf(method, payment), gatewayRef: o.gatewayRef ?? null,
    amountHalalas: o.amountHalalas, status, code: null, paidAt: status === 'paid' ? (o.paidAt ?? null) : null, failedAt: o.failedAt ?? null,
    receivedBy: o.receivedBy ?? null, lines: o.lines ?? null, confirmedAt, settleWeek, refundedHalalas: 0, heldRefundedHalalas: 0, refunds: [],
    breakdown: status === 'failed' ? null : breakdown(o.amountHalalas, { channel, payment, rates }), invoiceId: null,
    createdAt: o.createdAt ?? o.paidAt ?? o.failedAt ?? null, filled: false,
    weekStart: settleWeek, via: payment === 'clinic' ? 'monthly-invoice' : 'settlement', prepaidByPlan: Boolean(o.prepaidByPlan),
  }
}

const REF_RULES = {
  myfatoorah: { re: /^MF-(\d+)$/, make: (n) => `MF-${n}`, step: 29, start: 88100003 },
  tamara: { re: /^TM-(\d+)$/, make: (n) => `TM-${n}`, step: 13, start: 5510001 },
  clinic: { re: /^CASH-(\d+)$/, make: (n) => `CASH-${String(n).padStart(4, '0')}`, step: 1, start: 1 },
}
/** The next gateway reference after the highest stored one (payments + refunds). */
export function nextGatewayRef(rows, gateway) {
  const rule = REF_RULES[gateway] ?? REF_RULES.myfatoorah
  let max = 0
  for (const r of rows) {
    const m = rule.re.exec(String(r?.gatewayRef ?? ''))
    if (m) max = Math.max(max, Number(m[1]))
  }
  return rule.make(max ? max + rule.step : rule.start)
}

/** Insert a payment row (id NB-P-#### next, gateway ref when paid). → the row */
export async function insertPayment(o) {
  const [payments, refunds, rates] = await Promise.all([readCollection('payments'), readCollection('refunds'), contractRates()])
  const row = paymentRow({ ...o, rates, id: o.id ?? nextPaymentNo(payments) })
  if (row.status !== 'pending' && !row.gatewayRef) row.gatewayRef = nextGatewayRef([...payments, ...refunds], row.gateway)
  await insertRow('payments', row)
  return row
}

/**
 * Issue the simplified tax invoice of a PAID row (D9: the next number at payment time, e.g. INV-1448-02418; failed rows
 * never get one). Review S2: issued NOW (call it when the money is taken), so numbers follow issue order and are never
 * back-dated. Lines: the case plan lines (qty × unit) or the row's service / label. → the invoice
 */
export async function issueInvoice(payment, now, { lines = null } = {}) {
  if (payment.status !== 'paid') return null
  const invoices = await readCollection('invoices')
  if (payment.invoiceId) return invoices.find((i) => i.id === payment.invoiceId) ?? null
  const services = await readCollection('services')
  const year = toHijri(now.slice(0, 10)).year
  const id = nextDocNo(invoices.map((i) => i.id), 'INV', year, INVOICE_WIDTH)
  const svc = services.find((s) => s.id === payment.serviceId)
  const invLines = lines ?? [{ serviceId: payment.serviceId, label: svc?.name ?? payment.label ?? null, qty: 1, unitHalalas: payment.amountHalalas, totalHalalas: payment.amountHalalas }]
  const total = payment.amountHalalas
  const invoice = {
    id, type: 'simplified', branchId: payment.branchId, paymentId: payment.id, patientId: payment.patientId, caseId: payment.caseId ?? null,
    bookingId: payment.bookingId ?? null, visitId: payment.visitId ?? null, issuedAt: now, lines: invLines,
    totalHalalas: total, vatHalalas: vatFromGross(total), refundedHalalas: payment.refundedHalalas ?? 0,
    status: invoiceStatus(total, payment.refundedHalalas ?? 0), sends: [], creditNoteIds: [], qrPlaceholder: true,
  }
  await insertRow('invoices', invoice)
  await patchRow('payments', payment.id, (p) => ({ ...p, invoiceId: id }))
  return invoice
}

/**
 * The line(s) of a paid online row become due in the week of `at`. Multi-line rows: line `no`, else the next line not
 * confirmed and not refunded in full. A row / line refunded in full is never confirmed (review B1). → the row
 */
export async function confirmPayment(payment, at, { no = null } = {}) {
  if (!payment || payment.status !== 'paid') return payment
  return patchRow('payments', payment.id, (p) => {
    if (Array.isArray(p.lines) && p.lines.length) {
      const target = nextConfirmableLine(p, no)?.no
      if (target == null) return p
      return { ...p, lines: p.lines.map((l) => (l.no === target ? { ...l, confirmedAt: at, settleWeek: p.payment === 'online' ? weekStart(at) : null } : l)) }
    }
    if (!rowConfirmable(p)) return p
    const settleWeek = p.payment === 'online' ? weekStart(at) : null
    return { ...p, confirmedAt: at, settleWeek, weekStart: settleWeek }
  })
}

/** Check-in / no-show: the booking's paid row becomes due (no-show: the provider keeps it, due at noShowAt). */
export async function confirmBookingPayment(bookingId, at) {
  const payments = await readCollection('payments')
  const p = payments.find((x) => x.bookingId === bookingId && x.status === 'paid' && !x.caseId)
  return p ? confirmPayment(p, at) : null
}

/**
 * Refund `amount` (halalas) of a paid row (D4): refundPlan decides held vs settled part and the provider cost; writes
 * the refund (RF-####, status 'refunding' for a gateway or 'done' when `done`), the credit note, and patches the
 * payment (refundedHalalas, refunds[], lines[]) and its invoice (refundedHalalas, status, creditNoteIds).
 * o: { reason, note?, by, auto?, causedBy?, requestId?, kind?, now, done? } → { refund, creditNote, invoice, payment, effect }
 */
export async function refundPayment(payment, amount, o) {
  const { now } = o
  const rates = await contractRates()
  const plan = refundPlan(payment, amount, rates)
  const [refunds, creditNotes, payments, invoices] = await Promise.all([readCollection('refunds'), readCollection('creditNotes'), readCollection('payments'), readCollection('invoices')])
  const id = nextSeqNo(refunds, 'RF')
  const year = toHijri(now.slice(0, 10)).year
  const cnId = nextDocNo(creditNotes.map((c) => c.id), 'CN', year, CN_WIDTH)
  const gateway = payment.gateway ?? gatewayOf(payment.method, payment.payment)
  const effect = {
    amount: plan.amount, heldPart: plan.heldPart, settledPart: plan.settledPart, commissionReturned: plan.commissionReturned, commissionVatReturned: plan.commissionVatReturned,
    feeKept: plan.feeKept, feeVatKept: plan.feeVatKept, providerCost: plan.providerCost, settles: plan.settles,
  }
  // v1.3: destination 'wallet' (Nabdi wallet, right away) | 'original' (back the way it was paid). A wallet refund is
  // the same refund row + credit note (Q5), done at once. An explicit 'original' from the Cancel dialog / an offer goes
  // out as 'refunding' (5 to 14 working days on a card; Tamara cancels the instalments). No destination = as before.
  const destination = o.destination ?? 'original'
  const done = destination === 'wallet' ? true : o.destination === 'original' && gateway !== 'clinic' ? false : o.done ?? (gateway === 'clinic' || Boolean(o.auto))
  const refund = {
    id, paymentId: payment.id, invoiceId: payment.invoiceId ?? null, creditNoteId: cnId, branchId: payment.branchId, patientId: payment.patientId,
    amountHalalas: amount, kind: o.kind ?? (amount === payment.amountHalalas - (payment.refundedHalalas ?? 0) ? 'full' : 'partial'),
    reason: o.reason, note: o.note ?? null, by: o.auto ? 'auto' : o.by, requestId: o.requestId ?? null, auto: Boolean(o.auto), causedBy: o.causedBy ?? 'provider',
    effect, status: done ? 'done' : 'refunding', createdAt: now, sentAt: now, doneAt: done ? now : null,
    method: payment.method, gateway, gatewayRef: gateway === 'clinic' ? null : nextGatewayRef([...payments, ...refunds], gateway), etaKey: destination === 'wallet' ? 'wallet' : etaKeyOf(payment.method),
    destination,
  }
  // Review N8: the credit note that refunds the rest of an invoice takes the rest of its VAT (no 1-halala drift).
  const inv = payment.invoiceId ? invoices.find((i) => i.id === payment.invoiceId) : null
  const priorCn = inv ? creditNotes.filter((c) => c.invoiceId === inv.id) : []
  const closes = inv && (inv.refundedHalalas ?? 0) + amount >= inv.totalHalalas
  const vat = closes ? Math.max(0, inv.vatHalalas - priorCn.reduce((n, c) => n + (c.vatHalalas ?? 0), 0)) : vatFromGross(amount)
  const creditNote = { id: cnId, invoiceId: payment.invoiceId ?? null, refundId: id, paymentId: payment.id, amountHalalas: amount, vatHalalas: vat, issuedAt: now }
  await insertRow('refunds', refund)
  await insertRow('creditNotes', creditNote)
  const byNo = new Map(plan.lines.map((l) => [l.no, l]))
  const nextPayment = await patchRow('payments', payment.id, (p) => {
    const multi = Array.isArray(p.lines) && p.lines.length
    return {
      ...p, refundedHalalas: (p.refundedHalalas ?? 0) + amount, refunds: [...(p.refunds ?? []), id],
      // Review B1: the part refunded while HELD is kept per line; the line settles on the remainder only.
      ...(multi ? {} : { heldRefundedHalalas: (p.heldRefundedHalalas ?? 0) + plan.heldPart }),
      lines: multi ? p.lines.map((l) => ({ ...l, refundedHalalas: byNo.get(l.no)?.refundedHalalas ?? l.refundedHalalas ?? 0, heldRefundedHalalas: byNo.get(l.no)?.heldRefundedHalalas ?? l.heldRefundedHalalas ?? 0 })) : p.lines,
    }
  })
  let invoice = null
  if (payment.invoiceId) {
    invoice = await patchRow('invoices', payment.invoiceId, (i) => {
      const refunded = (i.refundedHalalas ?? 0) + amount
      return { ...i, refundedHalalas: refunded, status: invoiceStatus(i.totalHalalas, refunded), creditNoteIds: [...(i.creditNoteIds ?? []), cnId] }
    })
  }
  return { refund, creditNote, invoice, payment: nextPayment, effect }
}

/** Provider-caused cancel of a booking paid online → full automatic refund (map §7.4). null when nothing was taken. */
export async function refundBookingPayment(bookingId, { now, reason = 'cancelled-by-us', causedBy = 'provider', destination, auto = true, by = null }) {
  const payments = await readCollection('payments')
  const p = payments.find((x) => x.bookingId === bookingId && x.status === 'paid' && x.payment === 'online' && !x.caseId)
  const rest = p ? p.amountHalalas - (p.refundedHalalas ?? 0) : 0
  if (!rest) return null
  return refundPayment(p, rest, { now, reason, auto, by, causedBy, kind: 'full', destination })
}

/** Automatic full refund of a prepaid visit's row (cancel-visit, not-home, plan pause). null when no row / nothing left. */
export async function refundVisitPayment(visitId, { now, reason, causedBy = 'provider', destination, auto = true, by = null }) {
  const payments = await readCollection('payments')
  const p = payments.find((x) => x.visitId === visitId && x.status === 'paid' && x.payment === 'online')
  const rest = p ? p.amountHalalas - (p.refundedHalalas ?? 0) : 0
  if (!rest) return null
  return refundPayment(p, rest, { now, reason, auto, by, causedBy, kind: 'full', destination })
}

/** Settlement lines of a case plan paid once (D1): one line per session (qty expanded), all held until confirmed. */
export function caseLines(c) {
  const out = []
  for (const l of c.lines ?? []) {
    for (let i = 0; i < (Number(l.qty) || 0); i++) {
      out.push({ no: out.length + 1, lineId: l.id, serviceId: l.serviceId ?? null, label: l.name ?? null, amountHalalas: l.priceHalalas, confirmedAt: null, settleWeek: null, refundedHalalas: 0, heldRefundedHalalas: 0 })
    }
  }
  return out
}

/**
 * Review S1 / Q2: a case-plan session becomes due when the patient checks in for it (same rule as bookings: check-in
 * confirms). The session booking is the case's (booking.caseId) or, without a case id, an online booking of the patient
 * with no paid row of its own for a service of their paid case. The first held, not fully refunded line of that service
 * is confirmed. Sessions never attended stay held (no-show confirms nothing). → the payment row or null.
 */
export async function confirmCaseSession(booking, at) {
  const [payments, cases] = await Promise.all([readCollection('payments'), readCollection('cases')])
  const own = payments.find((x) => x.bookingId === booking.id && x.status === 'paid' && !x.caseId)
  if (own) return null
  const isCaseBooking = (c) => booking.caseId ? booking.caseId === c.id : c.patientId === booking.patientId
  const paid = payments.filter((p) => p.caseId && p.status === 'paid' && Array.isArray(p.lines) && p.lines.length)
  for (const p of paid) {
    const c = cases.find((x) => x.id === p.caseId)
    if (!c || !isCaseBooking(c) || c.bookingId === booking.id) continue
    const line = paymentLinesOf(p).find((l) => l.serviceId === booking.serviceId && nextConfirmableLine(p, l.no))
    if (line) return confirmPayment(p, at, { no: line.no })
  }
  return null
}
const paymentLinesOf = (p) => (p.lines ?? []).map((l) => ({ no: l.no, serviceId: l.serviceId ?? null }))

/**
 * Cancel the rest of a case plan (review S1): every session not confirmed yet is refunded in full (held money → costs
 * the provider 0; RF + credit note on the plan's invoice). → refundPayment result or null when nothing is left.
 */
export async function refundCaseRest(caseId, { now, by, reason = 'cancelled-by-us', causedBy = 'provider', note = null }) {
  const payments = await readCollection('payments')
  const p = payments.find((x) => x.caseId === caseId && x.status === 'paid' && Array.isArray(x.lines) && x.lines.length)
  if (!p) return null
  const rest = p.lines.filter((l) => !l.confirmedAt).reduce((n, l) => n + l.amountHalalas - (l.refundedHalalas ?? 0), 0)
  if (rest <= 0) return null
  return refundPayment(p, rest, { now, reason, note, by, causedBy, kind: rest === p.amountHalalas - (p.refundedHalalas ?? 0) ? 'full' : 'partial' })
}

/**
 * Review S3: a prepaid visit (online, `paid`) gets its D1 row the moment the money is taken: held (not confirmed), its
 * invoice issued now. Done confirms it (recordVisitPayment); a cancel before refunds it (refundVisitPayment → RF + CN).
 * Idempotent: a visit with a row keeps it. → the row or null (not prepaid online).
 */
export async function takeVisitPayment(visit, now, { paidAt = now } = {}) {
  if (!visit?.paid || visit.payment === 'clinic') return null
  const payments = await readCollection('payments')
  const had = payments.find((p) => p.visitId === visit.id && p.status !== 'void')
  if (had) return had
  const row = await insertPayment({
    source: 'home-care', branchId: visit.branchId, visitId: visit.id, planId: visit.planId ?? null, sessionNo: visit.sessionNo ?? null,
    patientId: visit.patientId, practitionerId: visit.practitionerId ?? null, serviceId: visit.serviceId ?? null, channel: visit.channel ?? 'nabdi',
    payment: 'online', method: 'mada', amountHalalas: visit.priceHalalas, paidAt, createdAt: now, prepaidByPlan: Boolean(visit.planId),
  })
  await issueInvoice(row, now)
  return (await readCollection('payments')).find((p) => p.id === row.id) ?? row
}
/** Invoice lines of a case plan: one per plan line (qty × unit). */
export const caseInvoiceLines = (c) =>
  (c.lines ?? []).map((l) => ({ serviceId: l.serviceId ?? null, label: l.name ?? null, qty: Number(l.qty) || 0, unitHalalas: l.priceHalalas, totalHalalas: (Number(l.qty) || 0) * l.priceHalalas }))
