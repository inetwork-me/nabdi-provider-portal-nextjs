import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { clientPrac, findPrac, readCtx } from '@/lib/server/homecare-actions'

/**
 * POST { id } (flow practitioners) — Alert «وقّف الاستقبال». The practitioner gets no NEW visits (eligibility reason
 * 'paused'); visits already assigned stay with them and are listed for reassignment. 422 noChange when already paused.
 * → { practitioner, keep: [visit ids still assigned / on the way from today on] }
 */
export const POST = actionRoute('practitioners', async ({ body, s, now, branchIds, user }) => {
  const p = await findPrac(body.id, { s, branchIds })
  check(!p.paused, 'noChange')
  const row = await patchRow('practitioners', p.id, (x) => ({ ...x, paused: { at: now, by: user.id } }))
  const { visits } = await readCtx()
  const today = now.slice(0, 10)
  const keep = visits.filter((v) => v.practitionerId === p.id && v.date >= today && ['assigned', 'on-the-way'].includes(v.status)).map((v) => v.id)
  return { practitioner: clientPrac(row), keep }
}) // Q3: finishing action, not module-gated (scope checked in the handler)
