import { addDays } from '@/lib/dates'
import { riyadhDate } from './settlement'
import { access, hiddenModulesFor, FLOW_BY_KEY } from './roles'

/**
 * Notifications (Wave 6 map §6.7, §7.6, Q15–Q17, Q40–Q42). Pure; unit-tested in tests/unit/settings.test.js.
 * A row = { id NT-####, kind, ref, flow, branchId|null, userId|null, at, readBy[], data{} }. Title / meta are built at
 * read time from the referenced item (Q15: seed items win), never stored as text.
 */
export const KINDS = {
  'booking-request': { flow: 'reply-request', icon: 'calendar-1', tone: 'accent', event: 'newNabdiBooking', source: 'branch', action: 'reply' },
  'visit-late': { flow: 'track-visit', icon: 'routing-2', tone: 'warning', event: 'visitLate', source: 'homeCare', action: 'track' },
  'review-new': { flow: 'reply-review', icon: 'star-1', tone: 'warning', event: 'newReview', source: 'reviews', action: 'reply' },
  'settlement-sent': { flow: 'settlement', icon: 'wallet-money', tone: 'success', event: 'settlementPaid', source: 'finance', action: 'view' },
  'refund-request': { flow: 'refund', icon: 'empty-wallet', tone: 'accent', event: 'refundRequest', source: 'finance', action: 'review' },
  'schedule-conflict': { flow: 'schedule-conflict', icon: 'warning-2', tone: 'destructive', event: null, source: 'schedule', action: 'resolve' },
  'service-decision': { flow: 'edit-service', icon: 'shield-tick', tone: 'success', event: null, source: 'services', action: null },
  'sign-in-new-device': { flow: null, icon: 'lock', tone: 'accent', event: 'newDevice', source: 'security', action: 'notMe' },
  'invite-pending': { flow: 'users-permissions', icon: 'user-add', tone: 'accent', event: null, source: 'users', action: 'resend' },
  news: { flow: null, icon: 'info-circle', tone: 'accent', event: null, source: 'nabdi', action: null },
  'bank-change': { flow: 'contract-bank', icon: 'building-3', tone: 'accent', event: null, source: 'finance', action: 'viewAccount' },
  // v1.2 vehicles (brief §7.10): module «الرعاية المنزلية».
  'vehicle-kit-missing': { flow: 'vehicle-change', icon: 'box', tone: 'warning', event: 'vehicleKitMissing', source: 'homeCare', action: 'changeVehicle' },
  'vehicle-out-of-service': { flow: 'dispatch', icon: 'car', tone: 'warning', event: 'vehicleOutOfService', source: 'homeCare', action: 'assign' },
  'vehicle-doc-due': { flow: 'vehicle-add', icon: 'document-text', tone: 'warning', event: 'vehicleDocDue', source: 'homeCare', action: 'openVehicle' },
  // v1.3 Cancel with options (brief §7.7): what the patient did with a suggestion. Bookings → «Open booking»; Home care →
  // «Open visit». data = { patientId, amountHalalas, destination, at }.
  // v1.3 Figma C 2062:31264 / 31283 / 31302: picked = calendar-1, declined = close-circle, no reply = timer-1, all Warning.
  'offer-accepted': { flow: 'offer-time-booking', icon: 'calendar-1', tone: 'warning', event: 'offerAccepted', source: 'bookings', action: 'openBooking' },
  'offer-declined': { flow: 'offer-time-booking', icon: 'close-circle', tone: 'warning', event: 'offerDeclined', source: 'bookings', action: 'openBooking' },
  'offer-expired': { flow: 'offer-time-booking', icon: 'timer-1', tone: 'warning', event: 'offerExpired', source: 'bookings', action: 'openBooking' },
  'visit-offer-accepted': { flow: 'offer-time-visit', icon: 'calendar-1', tone: 'warning', event: 'visitOfferAccepted', source: 'homeCare', action: 'openVisit' },
  'visit-offer-declined': { flow: 'offer-time-visit', icon: 'close-circle', tone: 'warning', event: 'visitOfferDeclined', source: 'homeCare', action: 'openVisit' },
  'visit-offer-expired': { flow: 'offer-time-visit', icon: 'timer-1', tone: 'warning', event: 'visitOfferExpired', source: 'homeCare', action: 'openVisit' },
}
export const NOTIFICATION_KINDS = Object.keys(KINDS)
export const NOTIFICATION_TABS = ['all', 'unread']
/**
 * Org-wide money rows (Wave 6 review M4): the whole-hospital settlement and the bank account. Only the users who see
 * the whole-hospital money and the bank (finance orgView / bankPage: all branches + admin or accountant) get them.
 */
export const ORG_MONEY_KINDS = ['settlement-sent', 'bank-change']
export const seesOrgMoney = (user, role) => Boolean(user) && user.branchIds === 'all' && ['admin', 'accountant'].includes(role)

/** Where a row (and its action) goes (Q38). Rows without a target → null (news). */
export function hrefOf(n) {
  switch (n.kind) {
    case 'booking-request': return `/bookings?request=${n.ref}`
    case 'visit-late': return `/home-care/visits/${n.ref}`
    case 'review-new': return `/reviews?tab=awaiting&review=${n.ref}`
    case 'settlement-sent': return `/finance/settlements/${n.ref}`
    case 'refund-request': return `/finance/payments?request=${n.ref}`
    case 'schedule-conflict': return `/schedule/staff?week=${n.data?.week ?? ''}`
    case 'service-decision': return '/services/log'
    case 'invite-pending': return '/settings/users'
    case 'bank-change': return '/settings/bank'
    case 'vehicle-kit-missing': return `/home-care/visits/${n.ref}?changeVehicle=${n.ref}`
    case 'vehicle-out-of-service': return '/home-care/visits?vehicle=none'
    case 'vehicle-doc-due': return `/home-care/vehicles/${n.ref}`
    case 'offer-accepted': case 'offer-declined': case 'offer-expired': return `/bookings/${n.ref}`
    case 'visit-offer-accepted': case 'visit-offer-declined': case 'visit-offer-expired': return `/home-care/visits/${n.ref}`
    default: return null
  }
}

/**
 * Who sees a row (Q40): security rows only their user; news everyone; else the role must hold the row's flow
 * (access ≠ none; review rows for a doctor ('own') only on own reviews → `isOwn(n)`), the row's branch must be one of
 * the user's branches (`branchIds`, null = org-wide), and the module of the flow must not be hidden for that branch.
 * Wave 6 review M4 — a row is never shown when its target can't be opened by the user:
 *   visit-late for a field user ('own' on track-visit) → only their own visit (`isOwnVisit(n)`);
 *   settlement-sent / bank-change (org-wide money) → only `seesOrgMoney` users.
 * M3: a branch in «closing down» mode (branches[].closingModules) keeps its module visible, so the late-visit row of an
 * open visit stays while the visit is open.
 */
export function visibleTo({ role, user, branches = [], isOwn = () => true, isOwnVisit = () => false }) {
  const mine = new Set(branches.map((b) => b.id))
  return (n) => {
    const k = KINDS[n.kind]
    if (!k) return false
    if (n.userId) return n.userId === user?.id
    if (n.kind === 'news') return true
    const a = access(role, n.flow ?? k.flow)
    if (a === 'none') return false
    if (n.branchId && !mine.has(n.branchId)) return false
    const mod = FLOW_BY_KEY[n.flow ?? k.flow]?.module
    if (mod) {
      const scope = n.branchId ? branches.filter((b) => b.id === n.branchId) : branches
      // Org-wide rows: hidden only when the module is hidden in every branch the user has.
      if (scope.length && scope.every((b) => hiddenModulesFor({ branch: b, role }).includes(mod))) return false
    }
    if (n.kind === 'review-new' && a === 'own') return isOwn(n)
    if (n.kind === 'visit-late' && a === 'own') return isOwnVisit(n)
    if (ORG_MONEY_KINDS.includes(n.kind)) return seesOrgMoney(user, role)
    return true
  }
}
export const isRead = (n, userId) => (n.readBy ?? []).includes(userId)

/** Day group vs the demo clock in Riyadh (Q42): 'today' | 'yesterday' | 'earlier'. */
export function dayGroup(at, now) {
  const d = riyadhDate(at)
  const today = riyadhDate(now)
  if (d === today) return 'today'
  if (d === addDays(today, -1)) return 'yesterday'
  return 'earlier'
}
/**
 * The time line (Q42): < 60 min → { kind: 'minutes', n }; < 6 h and today → { kind: 'hours', n }; today / yesterday →
 * { kind: 'clock', at } («8:05 ص»); earlier → { kind: 'date', at } (Hijri «1 رجب»). Builders add « · {source}».
 */
export function timeLine(at, now) {
  const diff = Math.max(0, Date.parse(now) - Date.parse(at))
  const g = dayGroup(at, now)
  if (diff < 3600000) return { kind: 'minutes', n: Math.floor(diff / 60000) }
  if (g === 'today' && diff < 6 * 3600000) return { kind: 'hours', n: Math.floor(diff / 3600000) }
  if (g === 'earlier') return { kind: 'date', at }
  return { kind: 'clock', at }
}

/** Newest first, grouped: [{ key: 'today'|'yesterday'|'earlier', date (Riyadh day of the group's first row), rows }]. */
export function groupByDay(rows, now) {
  const sorted = [...rows].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
  const out = []
  for (const r of sorted) {
    const key = dayGroup(r.at, now)
    let g = out.find((x) => x.key === key)
    if (!g) out.push((g = { key, date: key === 'earlier' ? null : riyadhDate(r.at), rows: [] }))
    g.rows.push(r)
  }
  return out
}

/** Unread count for the badge (Q41): visible rows this user hasn't read. */
export const unreadCount = (rows, userId, visible) => rows.filter((n) => visible(n) && !isRead(n, userId)).length
