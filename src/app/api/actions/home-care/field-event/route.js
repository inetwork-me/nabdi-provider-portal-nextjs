import { actionRoute, devOnly } from '@/lib/server/actions'
import { check } from '@/lib/server/booking-actions'
import { clientVisit, fieldEvent, findVisit, readCtx } from '@/lib/server/homecare-actions'
import { FIELD_EVENTS } from '@/lib/domain/homecare'

/**
 * DEV ONLY (403 devOnly in production). POST { id, event: 'left'|'late'|'arrived'|'confirm'|'done'|'not-home', code?, lateMin? }
 * — the practitioner-app simulator (lead D9), so «awaiting → assign → left → arrived → code → done → amount due» runs
 * end to end. Flow track-visit (write): admin / coordinator act for the app; field users on their own visits only.
 * `visit-status` stays field-only in roles.js (no portal UI uses it). Rules: fieldEvent() in homecare-actions.js.
 * Errors: 409 wrongStatus · 422 invalidCode (6 digits checked against the secret visit code; 5 wrong in 10 min → 429
 * tooManyAttempts) · 409 codeRequired (done before the code). → { visit } (no code)
 */
export const POST = actionRoute('track-visit', async ({ body, s, now, branchIds, user, access }) => {
  devOnly()
  check(FIELD_EVENTS.includes(body.event))
  const v = await findVisit(body.id, { s, branchIds, access })
  check(v.practitionerId, 'wrongStatus')
  const ctx = await readCtx()
  const visit = await fieldEvent(v, body, { now, by: v.practitionerId, userId: user.id, districts: ctx.districts, practitioners: ctx.practitioners, patients: ctx.patients })
  return { visit: clientVisit(visit) }
}, { need: 'write' }) // Q3: finishing action, not module-gated (scope checked by findVisit)
