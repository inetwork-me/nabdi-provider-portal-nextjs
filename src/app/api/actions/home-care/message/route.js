import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { outbox } from '@/lib/server/schedule-actions'
import { act, findVisit } from '@/lib/server/homecare-actions'

/**
 * POST { id, text (1–500) } (flow track-visit, full) — Dialog «راسل {name}»: a message to the visit's practitioner in
 * the practitioner app (staff, not the patient). 400 invalidBody (empty / too long), 409 wrongStatus without a
 * practitioner. Outbox practitioner-message (practitioner id only). → { id (outbox row), practitionerId }
 */
export const POST = actionRoute('track-visit', async ({ body, s, now, branchIds, user, access }) => {
  const text = typeof body.text === 'string' ? body.text.trim() : ''
  check(text.length >= 1 && text.length <= 500)
  const v = await findVisit(body.id, { s, branchIds, access })
  check(v.practitionerId, 'wrongStatus')
  const [row] = await outbox([{ at: now, kind: 'practitioner-message', ref: v.id, to: { practitionerId: v.practitionerId }, from: user.id, text, channels: ['practitioner-app'] }])
  await patchRow('visits', v.id, (x) => ({ ...x, activity: [...(x.activity ?? []), act('message', now, user.id, { practitionerId: v.practitionerId })] }))
  return { id: row?.id ?? null, practitionerId: v.practitionerId }
}) // Q3: finishing action, not module-gated (scope checked in the handler)
