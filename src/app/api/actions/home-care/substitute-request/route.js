import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { act, assertEligible, clientVisit, findVisit, notifyPatient, patientChannels, pickChannels, readCtx, substituteEta } from '@/lib/server/homecare-actions'
import { SUBSTITUTE_REASONS, candidatesFor } from '@/lib/domain/homecare'

/**
 * POST { id, practitionerId, reason, channels[], check? } (flow substitute) — «أرسل طلب الموافقة» (map §7.3, lead rule).
 * Assigned / on-the-way visits only (409 wrongStatus); one request at a time (409 pendingApproval).
 * check: true → { candidates[candidate + eta{ km, etaMin, etaAt }], channels (the patient's available ones, SMS always —
 * patientChannels), reasons }. Eligibility uses LIVE state (S7): a practitioner on an on-the-way / in-session / late
 * visit that runs past the needed time is `busy` (candidate.busyWith{ visitId, freeAt }; eta from that visit's end).
 * The visit STAYS with the original practitioner until the patient agrees (dev reply: substitute-reply). reason ∈
 * late | emergency | load (422 reasonRequired); the substitute must be eligible (409 unavailable { reason }); channels
 * from her profile, never app-only (422 noChannel { channel } / appOnly).
 * → { visit (substitution { status: 'pending', from, to, reason, etaAt, km, channels, requestedAt, requestedBy }), eta }
 */
export const POST = actionRoute('substitute', async ({ body, s, now, branchIds, user, access }) => {
  const v = await findVisit(body.id, { s, branchIds, access })
  check(['assigned', 'on-the-way'].includes(v.status), 'wrongStatus')
  check(v.substitution?.status !== 'pending', 'pendingApproval')
  const ctx = await readCtx()
  const c = { practitioners: ctx.practitioners.filter((p) => p.branchId === v.branchId), visits: ctx.visits, districts: ctx.districts, now }
  const patient = ctx.patients.find((p) => p.id === v.patientId)
  if (body.check) {
    const candidates = candidatesFor(v, { ...c, excludeId: v.practitionerId }).map((x) => ({ ...x, eta: substituteEta(c.practitioners.find((p) => p.id === x.practitionerId), v, ctx.districts, now, x.busyWith, ctx.visits) }))
    return { candidates, channels: patientChannels(patient), reasons: SUBSTITUTE_REASONS }
  }
  check(SUBSTITUTE_REASONS.includes(body.reason), 'reasonRequired')
  check(typeof body.practitionerId === 'string' && body.practitionerId !== v.practitionerId)
  const prac = c.practitioners.find((p) => p.id === body.practitionerId)
  assertEligible(prac, v, c)
  const channels = pickChannels(body.channels, patient)
  const eta = substituteEta(prac, v, ctx.districts, now)
  const visit = await patchRow('visits', v.id, (x) => ({
    ...x,
    substitution: { status: 'pending', from: x.practitionerId, to: prac.id, reason: body.reason, etaAt: eta.etaAt, km: eta.km, channels, requestedAt: now, requestedBy: user.id, answeredAt: null },
    activity: [...(x.activity ?? []), act('substitute-requested', now, user.id, { practitionerId: prac.id, reason: body.reason, channels })],
  }))
  await notifyPatient('substitute-approval', patient, { at: now, ref: v.id, practitionerId: prac.id, channels })
  return { visit: clientVisit(visit), eta }
}) // Q3: finishing action, not module-gated (scope checked in the handler)
