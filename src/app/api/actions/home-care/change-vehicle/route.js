import { actionRoute } from '@/lib/server/actions'
import { changeVehicle } from '@/lib/server/vehicle-actions'

/** POST { id, vehicleCode, check? } (flow vehicle-change). → check: { candidates, current } · run: { visit, practitionerChanged, notified, toast } */
export const POST = actionRoute('vehicle-change', async (ctx) => changeVehicle(ctx.body, ctx))
