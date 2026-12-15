import { actionRoute } from '@/lib/server/actions'
import { saveClinic } from '@/lib/server/settings-actions'

/** POST { id?, branchId, specialtyCode, name?, doctorIds?, onNabdi?, location? } — Clinic sheet (§7.8, Q12, Q14). → { clinic, created } */
export const POST = actionRoute('facility', saveClinic)
