import { actionRoute } from '@/lib/server/actions'
import { savePref } from '@/lib/server/settings-actions'

/** POST { scope: 'mine'|'facility', event, channel, on } — saves at once (409 locked; facility = org admin). → { scope, event, channel, on } */
export const POST = actionRoute('notification-prefs', savePref, { need: 'write' })
