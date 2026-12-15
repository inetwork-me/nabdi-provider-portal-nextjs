import { actionRoute } from '@/lib/server/actions'
import { resendInvite } from '@/lib/server/settings-actions'

/** POST { id } — invited / expired → valid 7 days from now (Q33). Also the notification row action. → { user } */
export const POST = actionRoute('users-permissions', resendInvite)
