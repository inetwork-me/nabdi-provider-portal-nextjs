import { actionRoute } from '@/lib/server/actions'
import { saveQuiet } from '@/lib/server/settings-actions'

/** POST { scope, on, from, to } (Q25, Q43; 422 sameTime / timeInvalid). → { scope, quiet } */
export const POST = actionRoute('notification-prefs', saveQuiet, { need: 'write' })
