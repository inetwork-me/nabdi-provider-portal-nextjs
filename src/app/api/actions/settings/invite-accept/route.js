import { actionRoute, devOnly } from '@/lib/server/actions'
import { acceptInvite } from '@/lib/server/settings-actions'

/** POST { id } (dev only) — the invite is accepted: invited → active. → { user } */
export const POST = actionRoute('users-permissions', (ctx) => {
  devOnly()
  return acceptInvite(ctx)
})
