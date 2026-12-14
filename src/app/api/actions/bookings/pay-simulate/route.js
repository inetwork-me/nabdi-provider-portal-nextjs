import { bookingRoute, check, findScoped, patchRow } from '@/lib/server/booking-actions'
import { fail } from '@/lib/server/http'
import { PAYMENT_METHODS, planTotals } from '@/lib/domain/bookings'
import { breakdown } from '@/lib/domain/commission'
import { paymentCodeExpired } from '@/lib/domain/timers'

/**
 * DEV ONLY (refused in production). POST { caseId, method = 'mada' } → the patient paid through the QR code (the
 * «دفع المريض» event the Pay page polls for). Needs the case's pending payment with a live code (410 codeExpired).
 * Payment: method, payment 'online', breakdown online (10% + 2.5% fee, settled weekly); case 'paid'. → { case, payment }
 * Review B2: a code whose amount is not the current plan total (the plan changed after it was issued) is refused
 * with 422 amountMismatch, so a stale total can never be charged (the real payment webhook must do the same).
 * Paying a draft plan stays allowed (design question Q2: the draft frame offers «الدفع في العيادة»).
 */
const handler = bookingRoute('pay-at-clinic', async ({ body, now, branchIds }) => {
  const method = body.method ?? 'mada'
  check(PAYMENT_METHODS.includes(method) && method !== 'cash')
  const c = await findScoped('cases', body.caseId, branchIds)
  check(c.status !== 'paid', 'wrongStatus')
  check(c.paymentId, 'wrongStatus') // no live code (never issued, or voided by a plan change)
  const p = await findScoped('payments', c.paymentId, branchIds)
  check(p.status === 'pending' && p.code?.issuedAt, 'wrongStatus')
  check(!paymentCodeExpired(p.code.issuedAt, now), 'codeExpired')
  check(c.lines.length > 0, 'planEmpty')
  check(p.amountHalalas === planTotals(c.lines).gross, 'amountMismatch')
  const payment = await patchRow('payments', p.id, (x) => ({
    ...x, payment: 'online', method, status: 'paid', code: null, paidAt: now, breakdown: breakdown(x.amountHalalas, { channel: x.channel, payment: 'online' }),
  }))
  const next = await patchRow('cases', c.id, (x) => ({
    ...x, status: 'paid', paidAt: now, timeline: [...x.timeline, { at: now, type: 'paid', by: null, method, amountHalalas: payment.amountHalalas }],
  }))
  return { case: next, payment }
})

export async function POST(request, ctx) {
  if (process.env.NODE_ENV === 'production') return fail('forbidden', 403)
  return handler(request, ctx)
}
