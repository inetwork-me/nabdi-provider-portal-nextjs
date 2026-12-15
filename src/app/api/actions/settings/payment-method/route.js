import { actionRoute } from '@/lib/server/actions'
import { savePaymentMethod } from '@/lib/server/settings-actions'

/** POST { method, on } (org admin, Q45; 409 methodLocked, 422 lastMethod). → { methods } */
export const POST = actionRoute('contract-bank', savePaymentMethod)
