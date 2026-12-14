import { bookingRoute, check, findScoped, patchRow } from '@/lib/server/booking-actions'

/**
 * POST { id } → «عدّل الخطة»: a sent plan goes back to draft as version + 1 (flow case-plan). Sending it again
 * reaches the patient as a new version (timeline 'sent' carries the version). → { case }
 */
export const POST = bookingRoute('case-plan', async ({ body, now, branchIds, user }) => {
  const c = await findScoped('cases', body.id, branchIds)
  check(c.status === 'sent', 'wrongStatus')
  const next = await patchRow('cases', c.id, (x) => ({
    ...x, status: 'draft', version: x.version + 1, updatedAt: now, updatedBy: user.id,
    timeline: [...x.timeline, { at: now, type: 'edited', by: user.id, version: x.version + 1 }],
  }))
  return { case: next }
})
