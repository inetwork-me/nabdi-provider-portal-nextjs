import { bookingRoute, check, findScoped, patchRow } from '@/lib/server/booking-actions'
import { checkedChannels, planTotals, withinLineRange } from '@/lib/domain/bookings'

/**
 * POST { id } → send the plan to the patient (flow case-plan; Send-plan dialog 38:19908). Needs ≥ 1 valid line
 * (422 planEmpty / outOfRange) and ≥ 1 checked channel (422 noChannel; save channels with case-save first).
 * Status 'sent', sentAt = now, timeline { type: 'sent', version, channels }. → { case, channels, totals }
 */
export const POST = bookingRoute('case-plan', async ({ body, now, branchIds, user }) => {
  const c = await findScoped('cases', body.id, branchIds)
  check(c.status === 'draft', 'wrongStatus')
  check(c.lines.length > 0, 'planEmpty')
  check(c.lines.every(withinLineRange), 'outOfRange')
  const channels = checkedChannels(c.channels)
  check(channels.length > 0, 'noChannel')
  const next = await patchRow('cases', c.id, (x) => ({
    ...x, status: 'sent', sentAt: now, updatedAt: now, updatedBy: user.id,
    timeline: [...x.timeline, { at: now, type: 'sent', by: user.id, version: x.version, channels }],
  }))
  return { case: next, channels, totals: planTotals(next.lines) }
})
