import { actionRoute } from '@/lib/server/actions'
import { stepTour } from '@/lib/server/help'

/** POST { tour, step } — the tour engine moved to step `step` (Q22; 409 notRunning, 422 invalidStep). → { tour, step } */
export const POST = actionRoute(null, stepTour, { need: 'any' })
