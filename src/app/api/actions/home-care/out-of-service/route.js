import { actionRoute } from '@/lib/server/actions'
import { outOfService } from '@/lib/server/vehicle-actions'

/** POST { code, until, reason, todayVisits: 'move' | 'keep', check? } (flow vehicle-add). → check: { visits, moves, unplaced } · run: { vehicle, moved, kept, told, to, toast } */
export const POST = actionRoute('vehicle-add', async (ctx) => outOfService(ctx.body, ctx), { module: 'home-care' })
