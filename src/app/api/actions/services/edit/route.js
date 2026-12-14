import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { findService, assertCanEdit, addLog } from '@/lib/server/service-actions'
import { DURATIONS } from '@/lib/domain/services'

/**
 * POST { id, durationMin?, description?: {ar,en}|string|null } → edit a live / price-review service's duration and
 * description (no dialog drawn; map §5.6 UNSURE). Applies at once to new bookings; booked appointments keep their
 * stored durationMin. Log 'duration' / 'applied' (and 'edited' for the description). Price → edit-price; name,
 * category, branches of a live service are Nabdi-reviewed (not editable here). → { service }
 */
export const POST = actionRoute('edit-service', async ({ body, s, now, user, branchIds }) => {
  const svc = await findService(body.id, branchIds)
  assertCanEdit(s, svc)
  check(['live', 'price-review'].includes(svc.status), 'wrongStatus')
  const dur = body.durationMin
  check(dur === undefined || DURATIONS.includes(dur))
  const desc = body.description
  check(desc === undefined || desc === null || (typeof desc === 'string' && desc.length <= 500) || (typeof desc === 'object' && ['ar', 'en'].every((k) => typeof desc[k] === 'string' && desc[k].length <= 500)))
  const durChanged = dur !== undefined && dur !== svc.durationMin
  const descChanged = desc !== undefined && JSON.stringify(desc) !== JSON.stringify(svc.description ?? null)
  check(durChanged || descChanged, 'noChange')
  const service = await patchRow('services', svc.id, (x) => ({ ...x, ...(durChanged ? { durationMin: dur } : {}), ...(descChanged ? { description: desc } : {}), updatedAt: now }))
  await addLog([
    ...(durChanged ? [{ at: now, service, kind: 'duration', from: svc.durationMin, to: dur, by: user.id, result: 'applied' }] : []),
    ...(descChanged ? [{ at: now, service, kind: 'edited', by: user.id, result: 'applied' }] : []),
  ])
  return { service }
}, { module: 'services', need: 'write' })
