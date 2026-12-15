import { actionRoute } from '@/lib/server/actions'
import { bankChange } from '@/lib/server/settings-actions'

/** POST { step: 'send-code'|'resend' } | { step: 'submit', iban, holder, letter, otp } (org admin, §7.2, Q29–Q31). → { otp, ownerLast4, demoCode? } | { change } */
export const POST = actionRoute('contract-bank', bankChange)
