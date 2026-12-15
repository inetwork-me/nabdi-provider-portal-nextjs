import { actionRoute } from '@/lib/server/actions'
import { startTour } from '@/lib/server/help'

/** POST { tour } — «ابدأ» on a guided tour (Wave 7 Q18–Q22; Wave 6 keys accepted). → { tour, href, steps, missing } */
export const POST = actionRoute(null, startTour, { need: 'any' })
