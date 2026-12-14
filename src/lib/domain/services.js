import { allowedRange, changePercent, priceChangeDecision } from './pricing'
import { addWorkingDays } from './availability'

/**
 * Services & prices (Wave 3, docs/WAVE3_MAP.md §5.6, §9.3). Pure; labels live in messages/<locale>/services.json
 * (`status.*`, `category.*`, `visitType.*`, `logResult.*`, `requestType.*`); this file holds keys and Badge tones.
 *
 * Status model (one per service, plus `visible`):
 *   live          «معتمدة» / Live              bookable, list price applies to new bookings
 *   price-review  «تعديل سعر بالمراجعة»       a price change > 15% waits for Nabdi; the OLD price stays live
 *   pending       «بانتظار المراجعة»          a new service; not bookable, Visible switch disabled
 *   declined      «مرفوضة»                    not bookable, Visible switch disabled; can be edited + resent or deleted
 * `approved` (Wave 2 field) is derived: status ∈ { live, price-review }.
 */
export const SERVICE_STATUSES = ['live', 'price-review', 'pending', 'declined']
export const CATEGORIES = ['consult', 'dental', 'imaging', 'lab', 'physio', 'home-care']
export const VISIT_TYPES = ['clinic', 'home']
export const REQUEST_STATUSES = ['pending', 'approved', 'declined', 'withdrawn']
export const LOG_KINDS = ['price', 'new', 'hidden', 'shown', 'duration', 'withdrawn', 'deleted', 'approved', 'declined', 'edited']
export const LOG_RESULTS = ['applied', 'waiting', 'approved', 'declined', 'hidden', 'shown', 'withdrawn', 'deleted']
/** Duration options of the Add service sheet (minutes). */
export const DURATIONS = [10, 15, 20, 30, 40, 45, 60, 90]
/** Nabdi review reply time (working days, Sun–Thu). */
export const REVIEW_WORKING_DAYS = 2

/** Badge props (`<Badge variant tone>`) per service status (My services 2017:839). */
export const SERVICE_STATUS_BADGE = {
  live: { variant: 'success', tone: 'soft' },
  'price-review': { variant: 'warning', tone: 'soft' },
  pending: { variant: 'warning', tone: 'soft' },
  declined: { variant: 'destructive', tone: 'soft' },
}
/** Visit type badge: «بالعيادة» secondary · «زيارة منزلية» info. */
export const VISIT_TYPE_BADGE = {
  clinic: { variant: 'secondary', tone: 'soft' },
  home: { variant: 'info', tone: 'soft' },
}
/** Change log result badge (2019:2212). */
export const LOG_RESULT_BADGE = {
  applied: { variant: 'success', tone: 'soft' },
  waiting: { variant: 'warning', tone: 'soft' },
  approved: { variant: 'success', tone: 'soft' },
  declined: { variant: 'destructive', tone: 'soft' },
  hidden: { variant: 'secondary', tone: 'soft' },
  shown: { variant: 'success', tone: 'soft' },
  withdrawn: { variant: 'secondary', tone: 'soft' },
  deleted: { variant: 'secondary', tone: 'soft' },
}
/** Pending review card type badge: new service info · price change warning · declined destructive. */
export const REQUEST_TYPE_BADGE = {
  new: { variant: 'info', tone: 'soft' },
  price: { variant: 'warning', tone: 'soft' },
  declined: { variant: 'destructive', tone: 'soft' },
}
export const serviceStatusBadge = (status) => SERVICE_STATUS_BADGE[status] ?? null

/** Bookable at all (front desk, case plan): live or price-review, not deleted. Hidden services stay bookable. */
export const isBookable = (svc) => Boolean(svc) && !svc.deletedAt && (svc.status ? ['live', 'price-review'].includes(svc.status) : svc.approved !== false)
/** The Visible switch is enabled only for live / price-review services (brief §6d). */
export const canToggleVisible = (svc) => isBookable(svc)
/** `approved` (Wave 2 field) derived from the status. */
export const derivedApproved = (status) => status === 'live' || status === 'price-review'

/** Branch ids a service is offered in (Wave 2 rows had only `branchId`). */
export const serviceBranchIds = (svc) => (Array.isArray(svc?.branchIds) && svc.branchIds.length ? svc.branchIds : [svc?.branchId].filter(Boolean))

/** Reply-by date of a Nabdi review sent at `sentAt` (2 working days, Sun–Thu). */
export const replyByFor = (sentAt) => addWorkingDays(sentAt, REVIEW_WORKING_DAYS)

/**
 * The Edit price dialog's decision (3.11 / 3.12) for `svc` → new price:
 *   { decision: 'apply'|'review'|'none', changePct, range: { min, max } (no-review range of the CURRENT price) }.
 * Uses pricing.priceChangeDecision (±15%, inward rounding).
 */
export function priceDecision(currentHalalas, newHalalas) {
  return {
    decision: priceChangeDecision(currentHalalas, newHalalas),
    changePct: changePercent(currentHalalas, newHalalas),
    range: allowedRange(currentHalalas),
  }
}

/**
 * Re-base a case-plan range when a new list price goes live (map §9.3): min/max × new/old, rounded to the halala,
 * then clamped so min ≤ price ≤ max. Existing case lines keep the min/max they copied.
 */
export function rebaseRange(oldPrice, newPrice, { min, max }) {
  if (!oldPrice) return { min: newPrice, max: newPrice }
  const k = newPrice / oldPrice
  return { min: Math.min(Math.round(min * k), newPrice), max: Math.max(Math.round(max * k), newPrice) }
}

/** Apply a live price to a service row (apply now or Nabdi approval): price + re-based range. */
export function applyPrice(svc, newHalalas, at) {
  const r = rebaseRange(svc.priceHalalas, newHalalas, { min: svc.minHalalas ?? svc.priceHalalas, max: svc.maxHalalas ?? svc.priceHalalas })
  return { ...svc, priceHalalas: newHalalas, minHalalas: r.min, maxHalalas: r.max, updatedAt: at }
}

/**
 * Status transitions allowed by an action (→ the next status), or null when the action is refused (wrongStatus):
 *   edit-price  live → live (apply) | price-review (review); price-review → price-review (the request is updated)
 *   withdraw    pending → (removed) ; price-review → live
 *   resend      declined | pending → pending
 *   delete      declined → (removed)
 *   approve     pending → live ; price-review → live      (Nabdi, dev only)
 *   decline     pending → declined ; price-review → live (the old price stays)
 *   hide / show live | price-review → same status, visible false / true
 */
export function nextStatus(status, action, decision = null) {
  switch (action) {
    case 'edit-price':
      if (status === 'live') return decision === 'review' ? 'price-review' : 'live'
      if (status === 'price-review') return decision === 'review' ? 'price-review' : 'live'
      return null
    case 'withdraw':
      return status === 'pending' ? 'removed' : status === 'price-review' ? 'live' : null
    case 'resend':
      return status === 'declined' || status === 'pending' ? 'pending' : null
    case 'delete':
      return status === 'declined' ? 'removed' : null
    case 'approve':
      return status === 'pending' || status === 'price-review' ? 'live' : null
    case 'decline':
      return status === 'pending' ? 'declined' : status === 'price-review' ? 'live' : null
    case 'hide':
    case 'show':
    case 'edit':
      return status === 'live' || status === 'price-review' ? status : null
    default:
      return null
  }
}

/** One change log row (serviceLog). `name` is a snapshot so the row survives a delete. */
export const logEntry = ({ id, at, service, kind, from = null, to = null, by, result, requestId = null }) => ({
  id, at, serviceId: service.id, serviceName: service.name, kind, from, to, by, result, requestId,
})

/** Next id of a 'PREFIX-n' collection (SR-4, SL-9 …); `width` zero-pads (SF-0356). */
export function nextSeqId(prefix, rows = [], width = 0) {
  const re = new RegExp(`^${prefix}-(\\d+)$`)
  let max = 0
  for (const r of rows) {
    const m = re.exec(String(r?.id ?? r))
    if (m) max = Math.max(max, Number(m[1]))
  }
  return `${prefix}-${String(max + 1).padStart(width, '0')}`
}
