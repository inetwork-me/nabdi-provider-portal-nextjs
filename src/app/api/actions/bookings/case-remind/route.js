import { bookingRoute, check, findScoped, patchRow } from '@/lib/server/booking-actions'

/**
 * POST { id } → «ذكّر المريض» on a sent plan (flow case-plan). Goes out on the channels the plan was sent on
 * (map §3.2: build the toast body from them). → { case, channels }
 */
export const POST = bookingRoute('case-plan', async ({ body, now, branchIds, user }) => {
  const c = await findScoped('cases', body.id, branchIds)
  check(c.status === 'sent', 'wrongStatus')
  const channels = [...c.timeline].reverse().find((e) => e.type === 'sent')?.channels ?? []
  const next = await patchRow('cases', c.id, (x) => ({ ...x, timeline: [...x.timeline, { at: now, type: 'reminded', by: user.id, channels }] }))
  return { case: next, channels }
})
