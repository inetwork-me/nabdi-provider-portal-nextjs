import { actionRoute } from '@/lib/server/actions'
import { saveChannel } from '@/lib/server/settings-actions'

/** POST { channel, on, branchId? } — no branchId = the card switch for every branch (org admin, Q27; 422 lastChannel). → { branches } */
export const POST = actionRoute('booking-channels', saveChannel)
