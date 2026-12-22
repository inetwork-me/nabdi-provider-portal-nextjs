import 'server-only'
import { readCollection, updateCollection } from './store'
import { check } from './booking-actions'
import { canEditService, canHideService } from './services'
import { CATEGORIES, DURATIONS, VISIT_TYPES, logEntry, logSeq, nextSeqId, replyByFor, serviceBranchIds } from '@/lib/domain/services'
import { KIT_IDS } from '@/lib/domain/coverage'

/**
 * Shared plumbing of POST /api/actions/services/<name> (Wave 3). Call inside an actionRoute handler (store lock held).
 * Every write appends a serviceLog row (name snapshot) so the Change log survives deletes.
 */

/** The service `id` offered in one of `branchIds`, not deleted; throws notFound (also for another branch's row). */
export async function findService(id, branchIds) {
  check(typeof id === 'string' && id.length > 0 && id.length < 60)
  const rows = await readCollection('services')
  const svc = rows.find((x) => x.id === id && !x.deletedAt)
  check(svc && serviceBranchIds(svc).some((b) => branchIds.includes(b)), 'notFound')
  return svc
}

/** Edit right on this row: admin, or coordinator ('home-services') on home-visit rows only → 403 forbidden. */
export const assertCanEdit = (s, svc) => check(canEditService(s.role, svc), 'forbidden', 403)
/** Hide / show right on this row (review S12): admin any row; coordinator home-visit rows only → 403 forbidden. */
export const assertCanHide = (s, svc) => check(canHideService(s.role, svc), 'forbidden', 403)

/** Append log rows → the stamped rows. rows: logEntry args without id. */
export async function addLog(rows) {
  const all = await readCollection('serviceLog')
  let n = Number(nextSeqId('SL', all).slice(3))
  let seq = all.reduce((m, r) => Math.max(m, logSeq(r)), 0) + 1
  const stamped = rows.map((r) => logEntry({ ...r, id: `SL-${n++}`, seq: seq++ }))
  await updateCollection('serviceLog', (xs) => [...xs, ...stamped])
  return stamped
}

/** Insert a Nabdi review request (type 'new' | 'price'); reply-by = 2 working days (D10). → the row */
export async function addRequest({ service, type, fromHalalas = null, toHalalas, changePct = null, reason = null, proposed = null, by, at, branchId }) {
  const all = await readCollection('serviceRequests')
  const row = {
    id: nextSeqId('SR', all), serviceId: service.id, branchId, type, fromHalalas, toHalalas, changePct, reason, proposed,
    sentBy: by, sentAt: at, replyBy: replyByFor(at), status: 'pending', decidedAt: null, nabdiReason: null,
  }
  await updateCollection('serviceRequests', (xs) => [...xs, row])
  return row
}

/** Mark a DECLINED request as handled (resent / deleted): it keeps its status but leaves Pending review. */
export async function retireRequest(id, at, extra = {}) {
  await updateCollection('serviceRequests', (xs) => xs.map((r) => (r.id === id ? { ...r, closedAt: at, ...extra } : r)))
}

/** Close a request (withdrawn / approved / declined). */
export async function closeRequest(id, status, at, nabdiReason = null) {
  let out = null
  await updateCollection('serviceRequests', (xs) => xs.map((r) => (r.id === id ? (out = { ...r, status, decidedAt: at, nabdiReason: nabdiReason ?? r.nabdiReason }) : r)))
  return out
}

const isName = (v, max = 80) => v && typeof v === 'object' && ['ar', 'en'].every((k) => typeof v[k] === 'string' && v[k].trim().length >= 2 && v[k].length <= max)
const isOptText = (v, max = 500) => v == null || (typeof v === 'object' && ['ar', 'en'].every((k) => typeof v[k] === 'string' && v[k].length <= max)) || (typeof v === 'string' && v.length <= max)
/** Max list price a service may carry (SAR 50,000). */
export const MAX_PRICE_HALALAS = 5000000
export const isPrice = (v) => Number.isInteger(v) && v >= 100 && v <= MAX_PRICE_HALALAS

/**
 * v1.2 (brief §7.9, Q5): «العدة المطلوبة» = kit ids of the catalogue (lib/domain/coverage KIT_IDS; the display-only
 * pair row is never stored). Home visits only: a clinic service always carries []. Unique, at most KIT_IDS.length.
 */
export function kitIdsOf(body, visitType, current = []) {
  // Not sent (older callers): a home service keeps its current kits.
  if (body.kitIds === undefined) return visitType === 'home' ? [...(current ?? [])] : []
  const raw = body.kitIds ?? []
  check(Array.isArray(raw) && raw.length <= KIT_IDS.length && raw.every((k) => KIT_IDS.includes(k)) && new Set(raw).size === raw.length)
  return visitType === 'home' ? KIT_IDS.filter((k) => raw.includes(k)) : []
}

/**
 * Validate the Add service sheet body (add / resend) and return the clean fields:
 * { name {ar,en}, category, nabdiSpecialty {ar,en}|null, visitType, clinicId|null, durationMin, priceHalalas,
 *   branchIds (session branches), description {ar,en}|string|null, kitIds [kit id] (home only, v1.2; not sent → `current`'s) }
 */
export async function serviceFields(body, s, current = null) {
  check(isName(body.name) && CATEGORIES.includes(body.category) && VISIT_TYPES.includes(body.visitType ?? 'clinic'))
  check(DURATIONS.includes(body.durationMin) && isPrice(body.priceHalalas))
  check(body.nabdiSpecialty == null || isName(body.nabdiSpecialty) || (typeof body.nabdiSpecialty === 'string' && body.nabdiSpecialty.length <= 80))
  check(isOptText(body.description))
  const branchIds = Array.isArray(body.branchIds) && body.branchIds.length ? body.branchIds : [s.branch?.id]
  check(branchIds.every((b) => s.branches.some((x) => x.id === b)))
  let clinicId = body.clinicId ?? null
  if (clinicId) {
    const clinics = await readCollection('clinics')
    const c = clinics.find((x) => x.id === clinicId)
    check(c && branchIds.includes(c.branchId), 'notFound')
  }
  const kitIds = kitIdsOf(body, body.visitType ?? 'clinic', current?.kitIds)
  const trim = (v) => (v == null ? null : typeof v === 'string' ? v.trim() : { ar: v.ar.trim(), en: v.en.trim() })
  return {
    name: trim(body.name), category: body.category, nabdiSpecialty: trim(body.nabdiSpecialty), visitType: body.visitType ?? 'clinic',
    clinicId, durationMin: body.durationMin, priceHalalas: body.priceHalalas, branchIds, description: trim(body.description), kitIds,
  }
}

/** Same kit list (order-free)? A service without `kitIds` has none. */
export const sameKits = (a, b) => [...(a ?? [])].sort().join('|') === [...(b ?? [])].sort().join('|')
