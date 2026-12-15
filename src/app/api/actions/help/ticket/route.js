import { actionRoute } from '@/lib/server/actions'
import { openTicket } from '@/lib/server/help'

/** POST { topic, branchId, text, image? } — Support dialog «أرسل» (§7.7). → { ticket } */
export const POST = actionRoute(null, openTicket, { need: 'any' })
