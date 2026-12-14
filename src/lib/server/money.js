import 'server-only'
import { readCollection } from './store'
import { patchRow, insertRow } from './booking-actions'
import { toHijri } from '@/lib/dates'
import { vatFromGross } from '@/lib/money'
import { breakdown } from '@/lib/domain/commission'
import { weekStart } from '@/lib/domain/settlement'
import { nextDocNo, nextPaymentNo, nextSeqNo } from '@/lib/domain/ids'
import { etaKeyOf, gatewayOf, invoiceStatus, normalizeMethod, refundPlan } from '@/lib/domain/finance'

/**
 * Money writes shared by every module (Wave 5, D1 / D9 / D4). Call inside an action handler (under the store lock).
 *
 *   paymentRow(o)                        → a full D1 payments row (same shape as scripts/seed/finance.mjs)
 *   nextGatewayRef(payments, gateway)    → 'MF-…' / 'TM-…' / 'CASH-####' after the highest one stored
 *   issueInvoice(payment, now)           → the ZATCA simplified invoice INV-<Hijri year>-##### of a paid row
 *                                          (idempotent: a row with invoiceId keeps it); payment.invoiceId set
 *   confirmPayment(payment, at)          → the line becomes due in the week of `at` (confirmedAt, settleWeek, weekStart)
 *   confirmBookingPayment(bookingId, at) → confirmPayment on the booking's paid row (check-in / no-show); null if none
 *   refundPayment(payment, amount, o)    → refund RF-#### + credit note CN-<y>-##### + payment / invoice patched
 *   refundBookingPayment(bookingId, o)   → full automatic refund of a paid online booking row (provider cancel)
 *   refundVisitPayment(visitId, o)       → full automatic refund of a prepaid visit row (cancel-visit / not-home / pause)
 */

const INVOICE_WIDTH = 5
const CN_WIDTH = 5

/** A complete payments row (D1). `confirmedAt` set → due in that week (online only). */
export function paymentRow(o) {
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
    receivedBy: o.receivedBy ?? null, lines: o.lines ?? null, confirmedAt, settleWeek, refundedHalalas: 0, refunds: [],
    breakdown: status === 'failed' ? null : breakdown(o.amountHalalas, { channel, payment }), invoiceId: null,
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
  const [payments, refunds] = await Promise.all([readCollection('payments'), readCollection('refunds')])
  const row = paymentRow({ ...o, id: o.id ?? nextPaymentNo(payments) })
  if (row.status !== 'pending' && !row.gatewayRef) row.gatewayRef = nextGatewayRef([...payments, ...refunds], row.gateway)
  await insertRow('payments', row)
  return row
}

/**
 * Issue the simplified tax invoice of a PAID row (D9: the next number at payment time, e.g. INV-1448-02418; failed rows
 * never get one). Lines: the case plan lines (qty × unit) or the row's service / label. → the invoice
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
    bookingId: payment.bookingId ?? null, visitId: payment.visitId ?? null, issuedAt: payment.paidAt ?? now, lines: invLines,
    totalHalalas: total, vatHalalas: vatFromGross(total), refundedHalalas: payment.refundedHalalas ?? 0,
    status: invoiceStatus(total, payment.refundedHalalas ?? 0), sends: [], creditNoteIds: [], qrPlaceholder: true,
  }
  await insertRow('invoices', invoice)
  await patchRow('payments', payment.id, (p) => ({ ...p, invoiceId: id }))
  return invoice
}

/** The line(s) of a paid online row become due in the week of `at`. Multi-line rows: the next unconfirmed line. */
export async function confirmPayment(payment, at, { no = null } = {}) {
  if (!payment || payment.status !== 'paid') return payment
  return patchRow('payments', payment.id, (p) => {
    if (Array.isArray(p.lines) && p.lines.length) {
      const target = no ?? p.lines.find((l) => !l.confirmedAt)?.no
      return { ...p, lines: p.lines.map((l) => (l.no === target && !l.confirmedAt ? { ...l, confirmedAt: at, settleWeek: p.payment === 'online' ? weekStart(at) : null } : l)) }
    }
    if (p.confirmedAt) return p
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
  const plan = refundPlan(payment, amount)
  const [refunds, creditNotes, payments] = await Promise.all([readCollection('refunds'), readCollection('creditNotes'), readCollection('payments')])
  const id = nextSeqNo(refunds, 'RF')
  const year = toHijri(now.slice(0, 10)).year
  const cnId = nextDocNo(creditNotes.map((c) => c.id), 'CN', year, CN_WIDTH)
  const gateway = payment.gateway ?? gatewayOf(payment.method, payment.payment)
  const effect = { amount: plan.amount, heldPart: plan.heldPart, settledPart: plan.settledPart, commissionReturned: plan.commissionReturned, feeKept: plan.feeKept, providerCost: plan.providerCost, settles: plan.settles }
  const done = o.done ?? (gateway === 'clinic' || Boolean(o.auto))
  const refund = {
    id, paymentId: payment.id, invoiceId: payment.invoiceId ?? null, creditNoteId: cnId, branchId: payment.branchId, patientId: payment.patientId,
    amountHalalas: amount, kind: o.kind ?? (amount === payment.amountHalalas - (payment.refundedHalalas ?? 0) ? 'full' : 'partial'),
    reason: o.reason, note: o.note ?? null, by: o.auto ? 'auto' : o.by, requestId: o.requestId ?? null, auto: Boolean(o.auto), causedBy: o.causedBy ?? 'provider',
    effect, status: done ? 'done' : 'refunding', createdAt: now, sentAt: now, doneAt: done ? now : null,
    method: payment.method, gateway, gatewayRef: gateway === 'clinic' ? null : nextGatewayRef([...payments, ...refunds], gateway), etaKey: etaKeyOf(payment.method),
  }
  const creditNote = { id: cnId, invoiceId: payment.invoiceId ?? null, refundId: id, paymentId: payment.id, amountHalalas: amount, vatHalalas: vatFromGross(amount), issuedAt: now }
  await insertRow('refunds', refund)
  await insertRow('creditNotes', creditNote)
  const byNo = new Map(plan.lines.map((l) => [l.no, l.refundedHalalas]))
  const nextPayment = await patchRow('payments', payment.id, (p) => ({
    ...p, refundedHalalas: (p.refundedHalalas ?? 0) + amount, refunds: [...(p.refunds ?? []), id],
    lines: Array.isArray(p.lines) && p.lines.length ? p.lines.map((l) => ({ ...l, refundedHalalas: byNo.get(l.no) ?? l.refundedHalalas ?? 0 })) : p.lines,
  }))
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
export async function refundBookingPayment(bookingId, { now, reason = 'cancelled-by-us', causedBy = 'provider' }) {
  const payments = await readCollection('payments')
  const p = payments.find((x) => x.bookingId === bookingId && x.status === 'paid' && x.payment === 'online' && !x.caseId)
  const rest = p ? p.amountHalalas - (p.refundedHalalas ?? 0) : 0
  if (!rest) return null
  return refundPayment(p, rest, { now, reason, auto: true, causedBy, kind: 'full' })
}

/** Automatic full refund of a prepaid visit's row (cancel-visit, not-home, plan pause). null when no row / nothing left. */
export async function refundVisitPayment(visitId, { now, reason, causedBy = 'provider' }) {
  const payments = await readCollection('payments')
  const p = payments.find((x) => x.visitId === visitId && x.status === 'paid' && x.payment === 'online')
  const rest = p ? p.amountHalalas - (p.refundedHalalas ?? 0) : 0
  if (!rest) return null
  return refundPayment(p, rest, { now, reason, auto: true, causedBy, kind: 'full' })
}

/** Settlement lines of a case plan paid once (D1): one line per session (qty expanded), all held until confirmed. */
export function caseLines(c) {
  const out = []
  for (const l of c.lines ?? []) {
    for (let i = 0; i < (Number(l.qty) || 0); i++) {
      out.push({ no: out.length + 1, lineId: l.id, serviceId: l.serviceId ?? null, label: l.name ?? null, amountHalalas: l.priceHalalas, confirmedAt: null, settleWeek: null, refundedHalalas: 0 })
    }
  }
  return out
}
/** Invoice lines of a case plan: one per plan line (qty × unit). */
export const caseInvoiceLines = (c) =>
  (c.lines ?? []).map((l) => ({ serviceId: l.serviceId ?? null, label: l.name ?? null, qty: Number(l.qty) || 0, unitHalalas: l.priceHalalas, totalHalalas: (Number(l.qty) || 0) * l.priceHalalas }))
