import { actionRoute } from '@/lib/server/actions'
import { inviteUser } from '@/lib/server/settings-actions'

/** POST { name, sex, mobile, email, role, branchIds, clinicId? } — Invite sheet (§7.3, Q28, Q33, Q44). → { user: UserRow } */
export const POST = actionRoute('users-permissions', inviteUser)
