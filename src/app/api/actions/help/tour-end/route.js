import { actionRoute } from '@/lib/server/actions'
import { endTour } from '@/lib/server/help'

/** POST { tour, outcome: 'done' | 'closed' } — «خلصت» / «سكّر الجولة» (Q22; 409 notRunning). → { tour, outcome } */
export const POST = actionRoute(null, endTour, { need: 'any' })
