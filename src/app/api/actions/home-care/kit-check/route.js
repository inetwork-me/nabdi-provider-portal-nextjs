import { actionRoute } from '@/lib/server/actions'
import { kitCheck } from '@/lib/server/vehicle-actions'

/** POST { code, result: 'ok' | 'flag', items?, note?, check? } (flow vehicle-kit-check; field: own vehicle today). → { check, flagged, affected, toast } */
export const POST = actionRoute('vehicle-kit-check', async (ctx) => kitCheck(ctx.body, ctx), { need: 'write' }) // finishing action (closing branches keep it)
