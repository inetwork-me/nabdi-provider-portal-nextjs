import { actionRoute } from '@/lib/server/actions'
import { check } from '@/lib/server/booking-actions'
import { assertEligible, assignVisit, clientVisit, findVisit, homeCareReadIds, readCtx } from '@/lib/server/homecare-actions'
import { candidatesFor, suggestFor } from '@/lib/domain/homecare'

/**
 * POST { id, practitionerId?, check? } (flow dispatch) — Assign dialog «وزّعها» / Dispatch «عيّنها» (map §7.1).
 * Awaiting visits only (409 wrongStatus; after assignment a change is a Substitute, which needs the patient's OK).
 * check: true → { suggestion, candidates[{ practitionerId, ok, reason, km, inArea, load, freeFrom }] } (ranked; the
 * ineligible ones carry their reason for the disabled rows). Nothing written.
 * Eligibility uses live state (S7: on a live visit that runs past the needed time → busy, candidate.busyWith).
 * Else the practitioner must be eligible (409 unavailable { reason }); the visit becomes `assigned`, money held,
 * activity `assigned { auto: false }`, the patient is told on her profile channels (outbox visit-assigned).
 * → { visit, channels }
 */
export const POST = actionRoute('dispatch', async ({ body, s, now, branchIds, user, access }) => {
  const v = await findVisit(body.id, { s, branchIds, access })
  // Q3 + v1.1 decision 5: a branch with Home care off refuses assigning, except while it is «closing down» (open visits
  // left still need a practitioner to finish).
  check(homeCareReadIds(s, [v.branchId]).length === 1, 'forbidden', 403)
  check(v.status === 'awaiting-assignment', 'wrongStatus')
  const ctx = await readCtx()
  const c = { practitioners: ctx.practitioners.filter((p) => p.branchId === v.branchId), visits: ctx.visits, districts: ctx.districts, now }
  if (body.check) return { suggestion: suggestFor(v, c), candidates: candidatesFor(v, c) }
  check(typeof body.practitionerId === 'string')
  const prac = c.practitioners.find((p) => p.id === body.practitionerId)
  assertEligible(prac, v, c)
  const { visit, channels } = await assignVisit(v, prac, { now, by: user.id, patients: ctx.patients })
  return { visit: clientVisit(visit), channels }
}, { module: 'home-care' })
