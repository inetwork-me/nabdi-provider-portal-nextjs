import { actionRoute, devOnly } from '@/lib/server/actions'
import { verifyBank } from '@/lib/server/settings-actions'

/** POST { outcome: 'verified'|'rejected', note? } (dev only) — Nabdi's check of the pending change (Q29). → { outcome, fromWeek } */
export const POST = actionRoute('contract-bank', (ctx) => {
  devOnly()
  return verifyBank(ctx)
})
