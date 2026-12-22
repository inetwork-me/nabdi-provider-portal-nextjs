import { actionRoute } from '@/lib/server/actions'
import { check, insertRow } from '@/lib/server/booking-actions'
import { serviceFields, addRequest, addLog, assertCanEdit } from '@/lib/server/service-actions'
import { readCollection } from '@/lib/server/store'

/**
 * POST { name: {ar,en}, category, nabdiSpecialty?: {ar,en}, visitType: 'clinic'|'home', clinicId?, durationMin
 *        (DURATIONS), priceHalalas, branchIds?: [ids], description?: {ar,en}|string,
 *        kitIds?: [kit id] (v1.2 «العدة المطلوبة», home visits only; KIT_IDS) }
 * → a new service, always sent to Nabdi review (Add service sheet 3.10, flow edit-service; coordinator home only):
 * service `pending`, visible false (not bookable), request 'new', log 'new' / 'waiting'. → { service, request } (toast «sent»)
 */
export const POST = actionRoute('edit-service', async ({ body, s, now, user }) => {
  const f = await serviceFields(body, s)
  assertCanEdit(s, f)
  const rows = await readCollection('services')
  let n = rows.filter((x) => /^svc-new-\d+$/.test(x.id)).reduce((m, x) => Math.max(m, Number(x.id.slice(8))), 0) + 1
  const id = `svc-new-${n++}`
  check(!rows.some((x) => x.id === id))
  const draft = {
    id, branchId: f.branchIds[0], branchIds: f.branchIds, clinicId: f.clinicId, name: f.name, group: f.nabdiSpecialty ?? f.name, sub: null, kind: 'session',
    category: f.category, nabdiSpecialty: f.nabdiSpecialty, visitType: f.visitType, description: f.description, kitIds: f.kitIds,
    durationMin: f.durationMin, priceHalalas: f.priceHalalas, minHalalas: f.priceHalalas, maxHalalas: f.priceHalalas,
    approvedPriceHalalas: null, // set by Nabdi's approval (S5 baseline)
    status: 'pending', approved: false, visible: false, pendingRequestId: null, createdAt: now, updatedAt: now, deletedAt: null,
  }
  const request = await addRequest({
    service: draft, type: 'new', toHalalas: f.priceHalalas, by: user.id, at: now, branchId: draft.branchId,
    proposed: { name: f.name, category: f.category, nabdiSpecialty: f.nabdiSpecialty, visitType: f.visitType, durationMin: f.durationMin, priceHalalas: f.priceHalalas, branchIds: f.branchIds, kitIds: f.kitIds },
  })
  const service = await insertRow('services', { ...draft, pendingRequestId: request.id })
  await addLog([{ at: now, service, kind: 'new', to: f.priceHalalas, by: user.id, result: 'waiting', requestId: request.id }])
  return { service, request }
}, { module: 'services', need: 'write' })
