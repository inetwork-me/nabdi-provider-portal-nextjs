import { actionRoute } from '@/lib/server/actions'
import { check, patchRow } from '@/lib/server/booking-actions'
import { findService, assertCanEdit, serviceFields, addRequest, addLog, retireRequest, sameKits } from '@/lib/server/service-actions'
import { readCollection } from '@/lib/server/store'

/**
 * POST { id, …the Add service fields (see add) } → edit a DECLINED service and send it to Nabdi again («عدّل وأرسل
 * من جديد», flow edit-service): fields replaced, status `pending`, visible false, a new 'new' request, log 'new' /
 * 'waiting'. The old declined request is retired (`closedAt`, `resentAs`) so it leaves Pending review.
 * Body may carry `kitIds` (v1.2, home only; a changed list adds a 'kits' log row). Errors: wrongStatus (not declined). → { service, request } (toast «sent»)
 */
export const POST = actionRoute('edit-service', async ({ body, s, now, user, branchIds }) => {
  const svc = await findService(body.id, branchIds)
  assertCanEdit(s, svc)
  check(svc.status === 'declined', 'wrongStatus')
  const f = await serviceFields(body, s, svc)
  assertCanEdit(s, f)
  const request = await addRequest({
    service: svc, type: 'new', toHalalas: f.priceHalalas, by: user.id, at: now, branchId: f.branchIds[0],
    proposed: { name: f.name, category: f.category, nabdiSpecialty: f.nabdiSpecialty, visitType: f.visitType, durationMin: f.durationMin, priceHalalas: f.priceHalalas, branchIds: f.branchIds, kitIds: f.kitIds },
  })
  // The old declined request is retired (review): it leaves Pending review, the new request takes its place.
  const declined = (await readCollection('serviceRequests')).filter((r) => r.serviceId === svc.id && r.status === 'declined' && !r.closedAt && r.id !== request.id)
  for (const r of declined) await retireRequest(r.id, now, { resentAs: request.id })
  const service = await patchRow('services', svc.id, (x) => ({
    ...x, ...f, branchId: f.branchIds[0], group: f.nabdiSpecialty ?? f.name, minHalalas: f.priceHalalas, maxHalalas: f.priceHalalas,
    status: 'pending', approved: false, visible: false, pendingRequestId: request.id, updatedAt: now,
  }))
  await addLog([
    { at: now, service, kind: 'new', to: f.priceHalalas, by: user.id, result: 'waiting', requestId: request.id },
    ...(!sameKits(svc.kitIds, f.kitIds) && f.kitIds.length ? [{ at: now, service, kind: 'kits', from: svc.kitIds ?? [], to: f.kitIds, by: user.id, result: 'waiting', requestId: request.id }] : []),
  ])
  return { service, request }
}, { module: 'services', need: 'write' })
