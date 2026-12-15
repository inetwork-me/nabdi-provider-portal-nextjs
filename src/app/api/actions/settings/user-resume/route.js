import { actionRoute } from '@/lib/server/actions'
import { resumeUser } from '@/lib/server/settings-actions'

/** POST { id } — «رجّع الدخول» (Q9; 409 notPaused). → { user } */
export const POST = actionRoute('users-permissions', resumeUser)
