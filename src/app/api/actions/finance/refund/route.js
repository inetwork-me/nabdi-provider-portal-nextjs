import { actionRoute } from '@/lib/server/actions'
import { check, shortText } from '@/lib/server/booking-actions'
import { assertRefundable, findInvoice, isRefundReason, refundAndTell } from '@/lib/server/finance-actions'
import { contractRates } from '@/lib/server/contract'
import { breakdown } from '@/lib/domain/commission'
import { etaKeyOf, gatewayOf, refundPlan } from '@/lib/domain/finance'
import { DESTINATIONS } from '@/lib/domain/time-offer'

/**
 * POST (flow refund) — Refund dialog «استرداد» on an invoice (map §7.4, D4).
 *   { invoiceId, check: true } → { refundable, gross, commission, commissionVat, feeRate, gateway, etaKey, method, preview(full) }
 *   (commission + its 15% VAT recomputed from the contract at read time, v1.1 §6a.1 — never the stored breakdown copy)
 *   { invoiceId, kind: 'full'|'partial', amountHalalas, reason, note? } → { refund, creditNote, invoice, effect, channels }
 * full = the refundable rest (amount ignored); partial 0 < x ≤ rest (422 amountRange { max }). reason ∈ not-done ·
 * cancelled-by-us · partly-delivered · other (422 reasonRequired); other needs a note 1–500 (422 noteRequired).
 * 409 paymentFailed (no money taken) / fullyRefunded. Held money is taken first and costs the provider 0; the
 * confirmed part comes off the settlement of this week (commission returned pro rata, fee kept). Credit note CN-…;
 * the patient is told on the profile channels.
 * v1.3: optional destination 'wallet' (Nabdi wallet, done right away) | 'original' (default: the card / Tamara, 5 to 14
 * working days); anything else → 422 destinationRequired. Stored on the refund row (Finance destination line).
 */
export const POST = actionRoute('refund', async ({ body, now, branchIds, user }) => {
  const { payment } = await findInvoice(body.invoiceId, branchIds)
  const rest = assertRefundable(payment)
  if (body.check === true) {
    const rates = await contractRates()
    const b = breakdown(payment.amountHalalas, { channel: payment.channel ?? 'nabdi', payment: payment.payment === 'clinic' ? 'clinic' : 'online', rates })
    return {
      refundable: rest, gross: payment.amountHalalas, commission: b.commission, commissionVat: b.commissionVat, feeRate: payment.payment === 'online' ? rates.paymentFee : 0,
      gateway: payment.gateway ?? gatewayOf(payment.method, payment.payment), etaKey: etaKeyOf(payment.method), method: payment.method,
      preview: refundPlan(payment, rest, rates),
    }
  }
  check(['full', 'partial'].includes(body.kind))
  check(isRefundReason(body.reason), 'reasonRequired')
  check(shortText(body.note, 500))
  if (body.reason === 'other') check(typeof body.note === 'string' && body.note.trim().length > 0, 'noteRequired')
  const destination = body.destination ?? undefined
  check(destination === undefined || DESTINATIONS.includes(destination), 'destinationRequired')
  const amount = body.kind === 'full' ? rest : body.amountHalalas
  if (body.kind === 'partial') check(Number.isInteger(amount) && amount > 0 && amount <= rest, 'amountRange', 422, { max: rest })
  const out = await refundAndTell(payment, amount, { now, reason: body.reason, note: body.note?.trim() || null, by: user.id, kind: body.kind, causedBy: 'provider', destination })
  return { refund: out.refund, creditNote: out.creditNote, invoice: out.invoice, effect: out.effect, channels: out.channels }
}, { module: 'finance' })
