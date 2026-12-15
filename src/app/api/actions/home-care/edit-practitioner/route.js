import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { clientPrac, findPrac, pracFields, readCtx } from '@/lib/server/homecare-actions'

/**
 * POST { id, …add-practitioner fields } (flow practitioners) — Sheet «احفظ التعديل». Changes apply to upcoming visits
 * only (today's assigned visits stay, even above a lowered daily limit). The SCFHS number is read-only once verified
 * (422 licenceLocked). `mobile` is optional here: missing / blank keeps the stored number (S10: the sheet never holds
 * the full number; send it only when a new one was typed). Errors as add-practitioner. → { practitioner } (no raw mobile)
 */
export const POST = actionRoute('practitioners', async ({ body, s, now, branchIds, user }) => {
  const p = await findPrac(body.id, { s, branchIds })
  const ctx = await readCtx()
  const f = pracFields(body, { s, branchIds, districts: ctx.districts, edit: p })
  if (p.licence?.status === 'verified') check(f.scfhs === p.scfhs, 'licenceLocked')
  check(!ctx.practitioners.some((x) => x.id !== p.id && x.scfhs === f.scfhs), 'duplicateLicence')
  const row = await patchRow('practitioners', p.id, (x) => ({ ...x, ...f, updatedAt: now, updatedBy: user.id }))
  return { practitioner: clientPrac(row) }
}) // Q3: finishing action, not module-gated (scope checked in the handler)
