import { actionRoute } from '@/lib/server/actions'
import { notMe } from '@/lib/server/notifications'

/** POST { id } — «مو أنا» on a new-device row (Q17): ends the session event, alerts the org admins. → { event, notified } */
export const POST = actionRoute(null, ({ body, s, now }) => notMe(s, { id: body.id, now }), { need: 'any' })
