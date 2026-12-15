import { actionRoute, devOnly } from '@/lib/server/actions'
import { verifyBranch } from '@/lib/server/settings-actions'

/** POST { id } (dev only) — Nabdi checked the licence: pending-licence → active. → { branch } */
export const POST = actionRoute('facility', (ctx) => {
  devOnly()
  return verifyBranch(ctx)
})
