import { bookingRoute, check, findScoped, patchRow, voidPendingPayment } from '@/lib/server/booking-actions'

/**
 * POST { id } → «عدّل الخطة»: a sent plan goes back to draft as version + 1 (flow case-plan). Sending it again
 * reaches the patient as a new version (timeline 'sent' carries the version). → { case, voidedPaymentId }
 * Review B2: the plan is being changed, so a pending payment code of the old version is voided (status 'void',
 * code null) and unlinked; the Pay page then issues a new code at the new total.
 */
export const POST = bookingRoute('case-plan', async ({ body, now, branchIds, user }) => {
  const c = await findScoped('cases', body.id, branchIds)
  check(c.status === 'sent', 'wrongStatus')
  const voided = await voidPendingPayment(c, now)
  const next = await patchRow('cases', c.id, (x) => ({
    ...x, ...(voided ? { paymentId: null } : {}), status: 'draft', version: x.version + 1, updatedAt: now, updatedBy: user.id,
    timeline: [...x.timeline, { at: now, type: 'edited', by: user.id, version: x.version + 1 }],
  }))
  return { case: next, voidedPaymentId: voided?.id ?? null }
})
