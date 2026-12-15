import { actionRoute } from '@/lib/server/actions'
import { saveBranch } from '@/lib/server/settings-actions'

/** POST { id?, name, cityKey, district, phone, licence, modules: { homeCare, services } } — Branch sheet (§7.8, Q2, Q3). New = org admin → pending-licence. → { branch, created } */
export const POST = actionRoute('facility', saveBranch)
