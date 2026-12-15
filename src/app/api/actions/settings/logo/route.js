import { actionRoute } from '@/lib/server/actions'
import { saveLogo } from '@/lib/server/settings-actions'

/** POST { file: {name,size,type} | null } (org admin) — mock logo upload / remove (Q32). → { logo } */
export const POST = actionRoute('facility', saveLogo)
