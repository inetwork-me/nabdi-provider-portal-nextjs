import { actionRoute } from '@/lib/server/actions'
import { editVehicle } from '@/lib/server/vehicle-actions'

/** POST { code, …Add fields } (flow vehicle-add) — Edit vehicle sheet. Driver mobile left blank keeps the stored one. → { vehicle, toast } */
export const POST = actionRoute('vehicle-add', async (ctx) => editVehicle(ctx.body, { ...ctx, date: ctx.now.slice(0, 10) }), { module: 'home-care' })
