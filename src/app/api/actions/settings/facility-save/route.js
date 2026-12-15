import { actionRoute } from '@/lib/server/actions'
import { saveFacility } from '@/lib/server/settings-actions'

/** POST { name?, typeKey?, cr?, vat?, unifiedNumber?, email?, website?, address?, about? } (org admin) — Facility «احفظ» (§7.9, Q34, Q47). → { org (changed fields), lastEdit } */
export const POST = actionRoute('facility', saveFacility)
