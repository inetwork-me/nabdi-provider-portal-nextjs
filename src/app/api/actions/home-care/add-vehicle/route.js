import { actionRoute } from '@/lib/server/actions'
import { addVehicle } from '@/lib/server/vehicle-actions'

/** POST Add vehicle sheet (flow vehicle-add) — see vehicleFields() for the body and errors. → { vehicle, toast } */
export const POST = actionRoute('vehicle-add', async (ctx) => addVehicle(ctx.body, ctx), { module: 'home-care' })
