import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { act, findVisit, notifyPatient, pickChannels, readCtx } from '@/lib/server/homecare-actions'

/**
 * POST { id, channels? } (flow track-visit, write: admin / coordinator any visit; field own visits only) — «أرسل الرابط»
 * on Visit detail, or the row menu «أرسل رابط التتبع» (no channels → every available profile channel). Assigned /
 * on-the-way only (409 wrongStatus). Channels from the patient's profile, no Printed, never app-only (422 noChannel /
 * appOnly). Outbox tracking-link; activity tracking-sent. → { sent: channels, at }
 */
export const POST = actionRoute('track-visit', async ({ body, s, now, branchIds, user, access }) => {
  const v = await findVisit(body.id, { s, branchIds, access })
  check(['assigned', 'on-the-way'].includes(v.status), 'wrongStatus')
  const ctx = await readCtx()
  const patient = ctx.patients.find((p) => p.id === v.patientId) ?? { id: v.patientId }
  const channels = pickChannels(body.channels ?? null, patient)
  await patchRow('visits', v.id, (x) => ({ ...x, trackingSentAt: now, activity: [...(x.activity ?? []), act('tracking-sent', now, user.id, { channels })] }))
  await notifyPatient('tracking-link', patient, { at: now, ref: v.id, channels })
  return { sent: channels, at: now }
}, { need: 'write' }) // Q3: finishing action, not module-gated (scope checked by findVisit)
