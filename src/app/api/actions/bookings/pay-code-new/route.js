import { randomBytes } from 'node:crypto'
import { readCollection } from '@/lib/server/store'
import { bookingRoute, check, findScoped, patchRow, insertRow } from '@/lib/server/booking-actions'
import { planTotals } from '@/lib/domain/bookings'
import { nextPaymentNo } from '@/lib/domain/ids'

/**
 * POST { caseId } → issue the pay-at-clinic QR code (flow pay-at-clinic). Opening the Pay page with no payment yet,
 * and «رمز جديد». The case's pending payment keeps its number (NB-P-5531) with a new token + issuedAt = now (the old
 * code stops working); with none, a new NB-P number (nextPaymentNo). Amount = the plan total now, always (also when
 * re-issuing a pending row whose amount was set by an older plan). A voided row (review B2) is never revived.
 * → { payment }
 */
export const POST = bookingRoute('pay-at-clinic', async ({ body, now, branchIds }) => {
  const c = await findScoped('cases', body.caseId, branchIds)
  check(c.status !== 'paid', 'wrongStatus')
  check(c.lines.length > 0, 'planEmpty')
  const bookings = await readCollection('bookings')
  const channel = bookings.find((b) => b.id === c.bookingId)?.channel ?? 'nabdi'
  const amountHalalas = planTotals(c.lines).gross
  const code = { token: `nbp-${randomBytes(6).toString('hex')}`, issuedAt: now }
  const payments = await readCollection('payments')
  const live = payments.find((p) => p.id === c.paymentId && ['pending', 'expired'].includes(p.status))
  let payment
  if (live) payment = await patchRow('payments', live.id, (p) => ({ ...p, amountHalalas, channel, code, status: 'pending' }))
  else {
    payment = await insertRow('payments', {
      id: nextPaymentNo(payments), branchId: c.branchId, caseId: c.id, patientId: c.patientId, amountHalalas, channel,
      payment: 'online', method: null, code, status: 'pending', receivedBy: null, paidAt: null, invoiceId: null, breakdown: null, createdAt: now,
    })
    await patchRow('cases', c.id, (x) => ({ ...x, paymentId: payment.id }))
  }
  return { payment }
})
