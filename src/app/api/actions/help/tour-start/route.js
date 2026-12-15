import { actionRoute } from '@/lib/server/actions'
import { startTour } from '@/lib/server/help'

/** POST { tour } — «ابدأ» on a guided tour (Q19, Q20); Wave 7 runs the steps. → { tour, href } */
export const POST = actionRoute(null, startTour, { need: 'any' })
