import { actionRoute } from '@/lib/server/actions'
import { check } from '@/lib/server/booking-actions'
import { assertEligible, assignVisit, clientVisit, findVisit, homeCareReadIds, readCtx } from '@/lib/server/homecare-actions'
import { candidatesFor, suggestFor } from '@/lib/domain/homecare'
import { patchRow } from '@/lib/server/booking-actions'
import { assignPreview, readVehicleCtx, vehicleForAssign } from '@/lib/server/vehicle-actions'
import { vehicleOfPractitioner } from '@/lib/domain/coverage'
import { assignRowFor } from '@/lib/server/homecare'

/**
 * POST { id, practitionerId?, check? } (flow dispatch) — Assign dialog «وزّعها» / Dispatch «عيّنها» (map §7.1).
 * Awaiting visits only (409 wrongStatus; after assignment a change is a Substitute, which needs the patient's OK).
 * check: true → { suggestion, candidates[{ practitionerId, ok, reason, km, inArea, load, freeFrom }] } (ranked; the
 * ineligible ones carry their reason for the disabled rows). Nothing written.
 * Eligibility uses live state (S7: on a live visit that runs past the needed time → busy, candidate.busyWith).
 * Else the practitioner must be eligible (409 unavailable { reason }); the visit becomes `assigned`, money held,
 * activity `assigned { auto: false }`, the patient is told on her profile channels (outbox visit-assigned).
 * v1.2 (§7.7): body.vehicleCode (the «المركبة» Select) or the practitioner's vehicle today. check: true also returns
 * vehicles[{ code, type, ok, reason, coverage, crew }] for `practitionerId` (the live coverage line) and each
 * candidate's `vehicleCode`. An explicit vehicle without the service's kit → 409 vehicleMissingKit.
 * { check: true, row: true } → { row } — the Assign dialog's row for this visit (Visits row menu «وزّعها»).
 * → { visit, channels }
 */
export const POST = actionRoute('dispatch', async ({ body, s, now, branchIds, user, access }) => {
  const v = await findVisit(body.id, { s, branchIds, access })
  // Q3 + v1.1 decision 5: a branch with Home care off refuses assigning, except while it is «closing down» (open visits
  // left still need a practitioner to finish).
  check(homeCareReadIds(s, [v.branchId]).length === 1, 'forbidden', 403)
  check(v.status === 'awaiting-assignment', 'wrongStatus')
  if (body.check && body.row) return { row: await assignRowFor(s, v.id) }
  const ctx = await readCtx()
  const c = { practitioners: ctx.practitioners.filter((p) => p.branchId === v.branchId), visits: ctx.visits, districts: ctx.districts, now }
  const vctx = await readVehicleCtx()
  const vehOf = (pid) => vehicleOfPractitioner(pid, { vehicles: vctx.vehicles.filter((x) => x.branchId === v.branchId), days: vctx.vehicleDays, date: v.date })?.code ?? null
  if (body.check) {
    const sug = suggestFor(v, c)
    const pid = typeof body.practitionerId === 'string' ? body.practitionerId : sug?.practitionerId ?? null
    return {
      suggestion: sug && { ...sug, vehicleCode: vehOf(sug.practitionerId) },
      candidates: candidatesFor(v, c).map((x) => ({ ...x, vehicleCode: vehOf(x.practitionerId) })),
      vehicles: assignPreview(v, pid, vctx, { now }), defaultVehicle: pid ? vehOf(pid) : null,
    }
  }
  check(typeof body.practitionerId === 'string')
  check(body.vehicleCode == null || typeof body.vehicleCode === 'string')
  const prac = c.practitioners.find((p) => p.id === body.practitionerId)
  assertEligible(prac, v, c)
  const vehicleCode = vehicleForAssign(v, prac, vctx, { now, wanted: body.vehicleCode ?? null })
  const { visit, channels } = await assignVisit(v, prac, { now, by: user.id, patients: ctx.patients })
  const row = await patchRow('visits', v.id, (x) => ({ ...x, vehicleCode }))
  return { visit: clientVisit({ ...visit, vehicleCode: row.vehicleCode }), channels }
}, { module: 'home-care' })
