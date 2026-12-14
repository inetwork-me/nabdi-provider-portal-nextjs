import { readCollection } from '@/lib/server/store'
import { contractRates } from '@/lib/server/contract'
import { bookingRoute, check, findScoped, patchRow, insertRow } from '@/lib/server/booking-actions'
import { planTotals } from '@/lib/domain/bookings'
import { breakdown } from '@/lib/domain/commission'
import { can } from '@/lib/domain/roles'
import { nextPaymentNo } from '@/lib/domain/ids'
import { caseInvoiceLines, caseLines, issueInvoice, nextGatewayRef } from '@/lib/server/money'

/**
 * POST { caseId, amountHalalas, receivedBy } → «سجّل الدفع» in the Record-cash dialog (flow pay-at-clinic).
 * amountHalalas must equal the plan total (422 amountMismatch); receivedBy = a user of the branch with pay-at-clinic
 * rights. The payment row becomes method 'cash', payment 'clinic', breakdown(gross, { channel, payment: 'clinic' })
 * → fee 0, Nabdi commission billedMonthly. The case is 'paid'. → { case, payment }
 * The amount is always checked against the CURRENT plan total (a pending QR row at an older amount is overwritten
 * with the cash payment at the current total; a voided row is never reused).
 * Wave 5 (D1 / D9): gateway 'clinic', ref CASH-####, lines[] per session (never settled: the clinic holds the cash) and
 * the next invoice number. → { case, payment, invoice }
 */
export const POST = bookingRoute('pay-at-clinic', async ({ body, now, branchIds, user }) => {
  check(Number.isInteger(body.amountHalalas) && typeof body.receivedBy === 'string')
  const c = await findScoped('cases', body.caseId, branchIds)
  check(c.status !== 'paid', 'wrongStatus')
  check(c.lines.length > 0, 'planEmpty')
  const gross = planTotals(c.lines).gross
  check(body.amountHalalas === gross, 'amountMismatch')
  const [users, bookings, payments, refunds, rates] = await Promise.all([readCollection('users'), readCollection('bookings'), readCollection('payments'), readCollection('refunds'), contractRates()])
  const receiver = users.find((u) => u.id === body.receivedBy && u.status === 'active' && can(u.role, 'pay-at-clinic'))
  check(receiver && (receiver.branchIds === 'all' || receiver.branchIds.includes(c.branchId)), 'invalidBody')
  const channel = bookings.find((b) => b.id === c.bookingId)?.channel ?? 'nabdi'
  const paid = {
    amountHalalas: gross, channel, payment: 'clinic', method: 'cash', code: null, status: 'paid', receivedBy: receiver.id, recordedBy: user.id,
    paidAt: now, breakdown: breakdown(gross, { channel, payment: 'clinic', rates }), heldRefundedHalalas: 0,
    gateway: 'clinic', gatewayRef: nextGatewayRef([...payments, ...refunds], 'clinic'), instalments: null, lines: caseLines(c),
    confirmedAt: null, settleWeek: null, weekStart: null, via: 'monthly-invoice',
  }
  const live = payments.find((p) => p.id === c.paymentId && ['pending', 'expired'].includes(p.status))
  const row = live
    ? await patchRow('payments', live.id, (p) => ({ ...p, ...paid }))
    : await insertRow('payments', { id: nextPaymentNo(payments), branchId: c.branchId, source: 'case', caseId: c.id, patientId: c.patientId, refundedHalalas: 0, refunds: [], invoiceId: null, createdAt: now, ...paid })
  const invoice = await issueInvoice(row, now, { lines: caseInvoiceLines(c) })
  const payment = { ...row, invoiceId: invoice?.id ?? null }
  const next = await patchRow('cases', c.id, (x) => ({
    ...x, status: 'paid', paidAt: now, paymentId: payment.id,
    timeline: [...x.timeline, { at: now, type: 'paid', by: user.id, method: 'cash', amountHalalas: gross }],
  }))
  return { case: next, payment, invoice }
})
