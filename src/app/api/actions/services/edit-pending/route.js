import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { findService, assertCanEdit, serviceFields, addLog, sameKits } from '@/lib/server/service-actions'
import { readCollection, updateCollection } from '@/lib/server/store'

/**
 * POST { id, …the Add service fields (see add) } → edit a PENDING new service in place (Pending review «عدّل الطلب» on
 * a new-service card; flow edit-service, coordinator home only). Same service id, same request id: the service's
 * fields and the open 'new' request's `proposed` / `toHalalas` are replaced (`editedAt`); reply-by is unchanged.
 * Log 'edited' / 'waiting' (+ 'kits' when the v1.2 kit list changed). Body may carry `kitIds` (home only). Errors: wrongStatus (not a pending new service) · noChange 422 · forbidden.
 * → { service, request } (toast «sent»)
 */
export const POST = actionRoute('edit-service', async ({ body, s, now, user, branchIds }) => {
  const svc = await findService(body.id, branchIds)
  assertCanEdit(s, svc)
  const req = svc.pendingRequestId ? (await readCollection('serviceRequests')).find((r) => r.id === svc.pendingRequestId) : null
  check(svc.status === 'pending' && req?.status === 'pending' && req.type === 'new', 'wrongStatus')
  const f = await serviceFields(body, s, svc)
  assertCanEdit(s, f)
  const proposed = { name: f.name, category: f.category, nabdiSpecialty: f.nabdiSpecialty, visitType: f.visitType, durationMin: f.durationMin, priceHalalas: f.priceHalalas, branchIds: f.branchIds, kitIds: f.kitIds }
  const same = (k) => JSON.stringify(svc[k] ?? null) === JSON.stringify(f[k] ?? null)
  const kitsChanged = !sameKits(svc.kitIds, f.kitIds)
  check(kitsChanged || !['name', 'category', 'nabdiSpecialty', 'visitType', 'clinicId', 'durationMin', 'priceHalalas', 'branchIds', 'description'].every(same), 'noChange')
  let request = null
  await updateCollection('serviceRequests', (xs) => xs.map((r) => (r.id === req.id ? (request = { ...r, proposed, toHalalas: f.priceHalalas, branchId: f.branchIds[0], editedAt: now }) : r)))
  const service = await patchRow('services', svc.id, (x) => ({
    ...x, ...f, branchId: f.branchIds[0], group: f.nabdiSpecialty ?? f.name, minHalalas: f.priceHalalas, maxHalalas: f.priceHalalas, updatedAt: now,
  }))
  // v1.2: a changed kit list gets its own row («أضفنا العدة المطلوبة: …», `to` = the kit ids).
  await addLog([
    { at: now, service, kind: 'edited', to: f.priceHalalas, by: user.id, result: 'waiting', requestId: req.id },
    ...(kitsChanged && f.kitIds.length ? [{ at: now, service, kind: 'kits', from: svc.kitIds ?? [], to: f.kitIds, by: user.id, result: 'waiting', requestId: req.id }] : []),
  ])
  return { service, request }
}, { module: 'services', need: 'write' })
