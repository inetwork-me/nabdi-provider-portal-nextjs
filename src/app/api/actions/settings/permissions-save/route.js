import { actionRoute } from '@/lib/server/actions'
import { savePermissions } from '@/lib/server/settings-actions'

/** POST { values: { [rowKey]: { [role]: can|view|none } } } (org admin, Q4/Q5) — applied on the next request. → { changed, rows } */
export const POST = actionRoute('users-permissions', savePermissions)
