import { actionRoute } from '@/lib/server/actions'
import { backInService } from '@/lib/server/vehicle-actions'

/** POST { code } (flow vehicle-add). → { vehicle, toast } */
export const POST = actionRoute('vehicle-add', async (ctx) => backInService(ctx.body, ctx), { module: 'home-care' })
