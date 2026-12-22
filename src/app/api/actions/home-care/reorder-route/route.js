import { actionRoute } from '@/lib/server/actions'
import { reorderRoute } from '@/lib/server/vehicle-actions'

/** POST { code, order[visitId], check? } (flow vehicle-change). → check: { changes } · run: { order, changes, told, toast } */
export const POST = actionRoute('vehicle-change', async (ctx) => reorderRoute(ctx.body, ctx))
