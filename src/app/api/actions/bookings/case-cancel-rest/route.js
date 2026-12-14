import { bookingRoute, check, findScoped, patchRow, shortText } from '@/lib/server/booking-actions'
import { isRefundReason } from '@/lib/server/finance-actions'
import { notifyPatient } from '@/lib/server/homecare-actions'
import { readCollection } from '@/lib/server/store'
import { refundCaseRest } from '@/lib/server/money'

/**
 * POST { caseId, reason = 'cancelled-by-us', note? } → cancel the rest of a PAID case plan (flow case-plan; review S1).
 * Every session not confirmed yet (never checked in) is refunded in one refund: held money → costs the provider 0
 * (D4), RF-#### + credit note on the plan's invoice, the patient is told (refund-sent). Confirmed sessions stay settled.
 * The case stays 'paid' and gets restCancelledAt + timeline { type: 'rest-cancelled', amountHalalas, refundId }.
 * 409 wrongStatus (not paid) · 409 nothingLeft (every session confirmed or refunded) · 422 reasonRequired.
 * → { case, refund, creditNote, invoice, effect, channels }
 */
export const POST = bookingRoute('case-plan', async ({ body, now, branchIds, user }) => {
  const reason = body.reason ?? 'cancelled-by-us'
  check(isRefundReason(reason), 'reasonRequired')
  check(shortText(body.note, 500))
  const c = await findScoped('cases', body.caseId, branchIds)
  check(c.status === 'paid', 'wrongStatus')
  const out = await refundCaseRest(c.id, { now, by: user.id, reason, note: body.note?.trim() || null })
  check(out, 'nothingLeft', 409)
  const patients = await readCollection('patients')
  const patient = patients.find((p) => p.id === c.patientId) ?? { id: c.patientId }
  const channels = await notifyPatient('refund-sent', patient, { at: now, ref: out.refund.id, amountHalalas: out.refund.amountHalalas, invoiceId: out.refund.invoiceId })
  const next = await patchRow('cases', c.id, (x) => ({
    ...x, restCancelledAt: now, updatedAt: now, updatedBy: user.id,
    timeline: [...(x.timeline ?? []), { at: now, type: 'rest-cancelled', by: user.id, amountHalalas: out.refund.amountHalalas, refundId: out.refund.id }],
  }))
  return { case: next, refund: out.refund, creditNote: out.creditNote, invoice: out.invoice, effect: out.effect, channels }
})
