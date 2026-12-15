import { actionRoute } from '@/lib/server/actions'
import { pauseUser } from '@/lib/server/settings-actions'

/** POST { id } — Pause access alert (Q9; 409 self / lastAdmin / alreadyPaused). → { user } */
export const POST = actionRoute('users-permissions', pauseUser)
