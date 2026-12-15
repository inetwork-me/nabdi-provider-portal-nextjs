import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { outbox } from '@/lib/server/schedule-actions'
import { readCollection } from '@/lib/server/store'
import { act, findVisit } from '@/lib/server/homecare-actions'

/**
 * POST { id } (flow track-visit, full) — «اتصل فيه»: a masked bridge call (toast «نتصل فيك الحين · نوصلك ب{name} بدون
 * ما تنكشف الأرقام»). Mocked: outbox bridge-call (user → practitioner). No number is revealed: the result carries the
 * practitioner's MASKED mobile only. 409 wrongStatus without a practitioner. → { id (outbox row), practitionerId, masked }
 */
export const POST = actionRoute('track-visit', async ({ body, s, now, branchIds, user, access }) => {
  const v = await findVisit(body.id, { s, branchIds, access })
  check(v.practitionerId, 'wrongStatus')
  const prac = (await readCollection('practitioners')).find((p) => p.id === v.practitionerId)
  const [row] = await outbox([{ at: now, kind: 'bridge-call', ref: v.id, to: { practitionerId: v.practitionerId }, from: user.id, channels: ['bridge'] }])
  await patchRow('visits', v.id, (x) => ({ ...x, activity: [...(x.activity ?? []), act('call', now, user.id, { practitionerId: v.practitionerId })] }))
  return { id: row?.id ?? null, practitionerId: v.practitionerId, masked: prac?.mobileMasked ?? null }
}) // Q3: finishing action, not module-gated (scope checked in the handler)
