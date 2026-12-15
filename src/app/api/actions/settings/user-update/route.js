import { actionRoute } from '@/lib/server/actions'
import { updateUser } from '@/lib/server/settings-actions'

/** POST { id, role?, branchIds?, title? } — Edit user (409 self / lastAdmin). → { user } */
export const POST = actionRoute('users-permissions', updateUser)
