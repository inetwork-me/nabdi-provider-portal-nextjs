import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { clientPrac, findPrac } from '@/lib/server/homecare-actions'

/** POST { id } (flow practitioners) — «رجّع الاستقبال» (builder copy). 422 noChange when not paused. → { practitioner } */
export const POST = actionRoute('practitioners', async ({ body, s, branchIds }) => {
  const p = await findPrac(body.id, { s, branchIds })
  check(p.paused, 'noChange')
  const row = await patchRow('practitioners', p.id, (x) => ({ ...x, paused: null }))
  return { practitioner: clientPrac(row) }
}) // Q3: finishing action, not module-gated (scope checked in the handler)
