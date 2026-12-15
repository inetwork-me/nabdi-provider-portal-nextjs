import { bookingRoute, check, findScoped, patchRow } from '@/lib/server/booking-actions'
import { fail } from '@/lib/server/http'
import { readCollection } from '@/lib/server/store'
import { contractRates } from '@/lib/server/contract'
import { caseInvoiceLines, caseLines, issueInvoice, nextGatewayRef } from '@/lib/server/money'
import { PAYMENT_METHODS, planTotals } from '@/lib/domain/bookings'
import { breakdown } from '@/lib/domain/commission'
import { gatewayOf, normalizeMethod } from '@/lib/domain/finance'
import { paymentCodeExpired } from '@/lib/domain/timers'
import { isDemo } from '@/lib/demo'

/**
 * DEV ONLY (refused in production). POST { caseId, method = 'mada' } → the patient paid through the QR code (the
 * «دفع المريض» event the Pay page polls for). Needs the case's pending payment with a live code (410 codeExpired).
 * Payment: method, payment 'online', breakdown online (10% + 2.5% fee, settled weekly); case 'paid'. → { case, payment }
 * Review B2: a code whose amount is not the current plan total (the plan changed after it was issued) is refused
 * with 422 amountMismatch, so a stale total can never be charged (the real payment webhook must do the same).
 * Paying a draft plan stays allowed (design question Q2: the draft frame offers «الدفع في العيادة»).
 * Wave 5 (D1 / D9): method 'mada' | 'card' | 'applePay' (or 'applepay') | 'tamara'; the row gets its gateway + ref, one
 * held settlement line per session (`lines[]`, qty expanded) and the next invoice number (INV-1448-02418 in the seed).
 * → { case, payment, invoice }
 */
const handler = bookingRoute('pay-at-clinic', async ({ body, now, branchIds }) => {
  check(body.method == null || (PAYMENT_METHODS.includes(body.method) || body.method === 'applePay'))
  const method = normalizeMethod(body.method ?? 'mada')
  check(method !== 'cash')
  const c = await findScoped('cases', body.caseId, branchIds)
  check(c.status !== 'paid', 'wrongStatus')
  check(c.paymentId, 'wrongStatus') // no live code (never issued, or voided by a plan change)
  const p = await findScoped('payments', c.paymentId, branchIds)
  check(p.status === 'pending' && p.code?.issuedAt, 'wrongStatus')
  check(!paymentCodeExpired(p.code.issuedAt, now), 'codeExpired')
  check(c.lines.length > 0, 'planEmpty')
  check(p.amountHalalas === planTotals(c.lines).gross, 'amountMismatch')
  const gateway = gatewayOf(method, 'online')
  const [payments, refunds, rates] = await Promise.all([readCollection('payments'), readCollection('refunds'), contractRates()])
  const gatewayRef = nextGatewayRef([...payments, ...refunds], gateway)
  const paid = await patchRow('payments', p.id, (x) => ({
    ...x, payment: 'online', method, instalments: method === 'tamara' ? 4 : null, gateway, gatewayRef, status: 'paid', code: null, paidAt: now,
    breakdown: breakdown(x.amountHalalas, { channel: x.channel, payment: 'online', rates }), lines: caseLines(c), confirmedAt: null, settleWeek: null, weekStart: null,
    heldRefundedHalalas: 0,
  }))
  const invoice = await issueInvoice(paid, now, { lines: caseInvoiceLines(c) })
  const payment = { ...paid, invoiceId: invoice?.id ?? null }
  const next = await patchRow('cases', c.id, (x) => ({
    ...x, status: 'paid', paidAt: now, timeline: [...x.timeline, { at: now, type: 'paid', by: null, method, amountHalalas: payment.amountHalalas }],
  }))
  return { case: next, payment, invoice }
})

export async function POST(request, ctx) {
  if (!isDemo()) return fail('forbidden', 403)
  return handler(request, ctx)
}
