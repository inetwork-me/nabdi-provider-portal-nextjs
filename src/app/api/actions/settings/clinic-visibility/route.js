import { actionRoute } from '@/lib/server/actions'
import { clinicVisibility } from '@/lib/server/settings-actions'

/** POST { id, on } — «تطلع في نبضي» (422 notOnNabdi / noLiveService). → { clinic } */
export const POST = actionRoute('facility', clinicVisibility)
