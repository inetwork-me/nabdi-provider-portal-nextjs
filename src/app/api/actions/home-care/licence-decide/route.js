import { actionRoute, devOnly } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { clientPrac, findPrac } from '@/lib/server/homecare-actions'

/**
 * DEV ONLY (403 devOnly in production). POST { id, decision: 'verify'|'reject' } (flow practitioners) — the SCFHS
 * answer, simulated (like services/nabdi-decide). 409 notPending unless the licence is pending. → { practitioner }
 */
export const POST = actionRoute('practitioners', async ({ body, s, now, branchIds }) => {
  devOnly()
  check(['verify', 'reject'].includes(body.decision))
  const p = await findPrac(body.id, { s, branchIds })
  check(p.licence?.status === 'pending', 'notPending')
  const verified = body.decision === 'verify'
  const row = await patchRow('practitioners', p.id, (x) => ({ ...x, licence: { ...x.licence, status: verified ? 'verified' : 'rejected', verifiedAt: verified ? now : null, decidedAt: now } }))
  return { practitioner: clientPrac(row) }
}) // Q3: finishing action, not module-gated (scope checked in the handler)
