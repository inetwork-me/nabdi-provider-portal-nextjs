import { actionRoute } from '@/lib/server/actions'
import { check } from '@/lib/server/booking-actions'
import { markRead } from '@/lib/server/notifications'

/** POST { ids?: [id] } | { all: true } — mark read (row open / «علّم الكل مقروء», Q41). Visible rows only. → { marked, unread } */
export const POST = actionRoute(null, async ({ body, s }) => {
  const all = body.all === true
  check(all || (Array.isArray(body.ids) && body.ids.length > 0 && body.ids.length <= 200 && body.ids.every((x) => typeof x === 'string')), 'invalidBody')
  return markRead(s, { ids: all ? null : body.ids, all })
}, { need: 'any' })
