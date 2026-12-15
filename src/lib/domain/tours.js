import { FLOW_BY_KEY, ROLES, access } from './roles'

/**
 * Guided tours registry (Wave 7 map §2.9, §6.3; WAVE7_PLUMBING D8–D13). Pure: the server (help.js) and the client tour
 * engine (components/portal/tours/**) both read it.
 *
 * TOURS = 33 entries: `firstDay` (id 0) + one per flow (ids 1–32 = the DESIGN_LOG flow numbers, key = the flow key).
 *   { id, key, flow (null = everyone), module (shell|bookings|schedule|services|home-care|finance|reviews|settings),
 *     start (route the tour opens on; may hold a :token), minutes, steps: [Step] }
 * Step = { n (1-based, the message key), anchor (data-tour id, null = a centred text step), route? (where the step lives;
 *   omitted = the previous step's route; may hold a :token), need? ('full' = full access to the tour's flow, or another
 *   flow key that must be full), optional? (skip the step when its anchor isn't on the page, e.g. a dialog the user
 *   didn't open; otherwise a missing / hidden anchor shows the popover centred, Q23) }
 * Tokens (resolved on the server from live data at tour-start, help.js resolveTourRoutes): see TOUR_TOKENS.
 * Copy keys (messages/<l>/tours/*.json, `tours` namespace): `<key>.title`, `<key>.steps.<n>.title|body`, `ui.*`.
 * Anchors: one element per id (lists: only the FIRST row / card carries it). Where an id can render twice (page-primary
 * in the full row and the round compact button; user-menu in the sidebar and the header) the engine takes the first
 * VISIBLE match.
 */

const S = (n, anchor, o = {}) => ({ n, anchor, ...o })

export const TOURS = [
  { id: 0, key: 'firstDay', flow: null, module: 'shell', start: '/', steps: [
    S(1, 'nav'), S(2, 'branch-switcher'), S(3, 'bookings-status', { need: 'pause-bookings' }), S(4, 'notifications-bell'), S(5, 'user-menu'), S(6, 'nav-help'),
  ] },
  { id: 1, key: 'pause-bookings', module: 'shell', start: '/', steps: [
    S(1, 'bookings-status'), S(2, 'pause-options', { optional: true }), S(3, 'pause-confirm', { optional: true }), S(4, 'paused-banner', { optional: true }),
  ] },
  { id: 2, key: 'reply-request', module: 'bookings', start: '/bookings', steps: [
    S(1, 'tab-requests'), S(2, 'request-countdown'), S(3, 'request-accept'), S(4, 'request-decline'), S(5, 'decline-reasons', { optional: true }),
  ] },
  { id: 3, key: 'new-booking', module: 'bookings', start: '/bookings', steps: [
    S(1, 'page-primary'), S(2, 'booking-patient', { route: '/bookings/new' }), S(3, 'booking-service'), S(4, 'booking-doctor'), S(5, 'booking-time'), S(6, 'booking-confirm'),
  ] },
  { id: 4, key: 'reschedule-cancel', module: 'bookings', start: '/bookings/list', steps: [
    S(1, 'tab-list'), S(2, 'booking-row'), S(3, 'page-secondary', { route: '/bookings/:booking' }), S(4, 'booking-cancel'), S(5, 'cancel-confirm', { optional: true }),
  ] },
  { id: 5, key: 'check-in', module: 'bookings', start: '/bookings/check-ins', steps: [
    S(1, 'tab-checkIns'), S(2, 'board-expected'), S(3, 'board-checkin'), S(4, 'checkin-code', { optional: true }), S(5, 'board-waiting'),
  ] },
  { id: 6, key: 'no-show', module: 'bookings', start: '/bookings/check-ins', steps: [
    S(1, 'board-expected'), S(2, 'board-noshow'), S(3, 'noshow-confirm', { optional: true }),
  ] },
  { id: 7, key: 'case-plan', module: 'bookings', start: '/bookings/check-ins', steps: [
    S(1, 'board-insession'), S(2, 'board-case'), S(3, 'plan-add', { route: '/bookings/cases/:case', need: 'full' }), S(4, 'plan-table', { need: 'full' }),
    S(5, 'page-secondary', { need: 'full' }), S(6, 'page-primary', { need: 'full' }),
  ] },
  { id: 8, key: 'pay-at-clinic', module: 'bookings', start: '/bookings/cases/:payCase/pay', steps: [
    S(1, 'pay-code'), S(2, 'pay-newcode'), S(3, 'pay-cash'), S(4, 'cash-amount', { optional: true }),
  ] },
  { id: 9, key: 'working-days', module: 'schedule', start: '/schedule', steps: [
    S(1, 'tab-workingDays'), S(2, 'hours-day'), S(3, 'hours-special'), S(4, 'page-primary'),
  ] },
  { id: 10, key: 'staff-schedules', module: 'schedule', start: '/schedule/staff', steps: [
    S(1, 'tab-staff'), S(2, 'staff-grid'), S(3, 'page-primary'), S(4, 'shift-form', { optional: true }), S(5, 'page-secondary'),
  ] },
  { id: 11, key: 'slot-rules', module: 'schedule', start: '/schedule/rules', steps: [
    S(1, 'tab-rules'), S(2, 'rule-card'), S(3, 'rule-slot-add'), S(4, 'page-primary'),
  ] },
  { id: 12, key: 'leave-holidays', module: 'schedule', start: '/schedule/leave', steps: [
    S(1, 'tab-leave'), S(2, 'page-primary'), S(3, 'leave-table'), S(4, 'leave-approve', { need: 'full' }), S(5, 'page-secondary', { need: 'full' }), S(6, 'holidays', { need: 'full' }),
  ] },
  { id: 13, key: 'schedule-conflict', module: 'schedule', start: '/schedule/staff?week=:conflictWeek', steps: [
    S(1, 'staff-conflict'), S(2, 'conflict-options', { optional: true }), S(3, 'conflict-confirm', { optional: true }),
  ] },
  { id: 14, key: 'edit-service', module: 'services', start: '/services', steps: [
    S(1, 'tab-mine'), S(2, 'page-primary'), S(3, 'service-sheet', { optional: true }), S(4, 'service-menu'), S(5, 'tab-pending'),
  ] },
  { id: 15, key: 'hide-service', module: 'services', start: '/services', steps: [
    S(1, 'service-visible'), S(2, 'service-menu'), S(3, 'tab-log'),
  ] },
  { id: 16, key: 'dispatch', module: 'home-care', start: '/home-care', steps: [
    S(1, 'tab-dispatch'), S(2, 'dispatch-awaiting'), S(3, 'dispatch-assign'), S(4, 'page-primary'), S(5, 'dispatch-map'), S(6, 'dispatch-practitioners'),
  ] },
  { id: 17, key: 'substitute', module: 'home-care', start: '/home-care/visits/:assignedVisit', steps: [
    S(1, 'visit-practitioner'), S(2, 'page-primary'), S(3, 'substitute-channels', { optional: true }), S(4, 'visit-timeline'),
  ] },
  { id: 18, key: 'track-visit', module: 'home-care', start: '/home-care/visits', steps: [
    S(1, 'tab-visits'), S(2, 'visit-row'), S(3, 'visit-timeline', { route: '/home-care/visits/:ownVisit' }), S(4, 'visit-sendlink'),
  ] },
  // Q17 (lead): the field app owns the status changes; the portal tour = Visits list + visit detail + a text step.
  { id: 19, key: 'visit-status', module: 'home-care', start: '/home-care/visits', steps: [
    S(1, 'tab-visits'), S(2, 'visit-row'), S(3, 'visit-timeline', { route: '/home-care/visits/:ownVisit' }), S(4, 'visit-sendlink'), S(5, null),
  ] },
  { id: 20, key: 'care-plans', module: 'home-care', start: '/home-care/plans', steps: [
    S(1, 'tab-plans'), S(2, 'plan-card'), S(3, 'page-primary'), S(4, 'plan-sessions', { route: '/home-care/plans/:plan' }), S(5, 'page-secondary'),
  ] },
  { id: 21, key: 'practitioners', module: 'home-care', start: '/home-care/practitioners', steps: [
    S(1, 'tab-practitioners'), S(2, 'practitioner-row'), S(3, 'practitioner-licence'), S(4, 'page-primary'),
  ] },
  { id: 22, key: 'settlement', module: 'finance', start: '/finance', steps: [
    S(1, 'tab-settlements'), S(2, 'settle-weeks'), S(3, 'settle-bank'), S(4, 'settle-pdf'), S(5, 'page-secondary', { route: '/finance/settlements/:week' }),
  ] },
  { id: 23, key: 'invoices', module: 'finance', start: '/finance/invoices', steps: [
    S(1, 'tab-invoices'), S(2, 'invoice-row'), S(3, 'invoice-actions'), S(4, 'page-primary', { route: '/finance/invoices/:invoice' }), S(5, 'send-channels', { optional: true }),
  ] },
  { id: 24, key: 'refund', module: 'finance', start: '/finance/payments', steps: [
    S(1, 'tab-payments'), S(2, 'refund-request'), S(3, 'refund-approve'), S(4, 'refund-form', { optional: true }),
  ] },
  { id: 25, key: 'reports', module: 'finance', start: '/finance/statements', steps: [
    S(1, 'tab-statements'), S(2, 'report-range'), S(3, 'report-channels'), S(4, 'page-primary'), S(5, 'statement-format', { optional: true }),
  ] },
  { id: 26, key: 'reply-review', module: 'reviews', start: '/reviews?tab=awaiting', steps: [
    // Builder C: the first repliable card opens with the composer (no «رد» button there) → composer, then its send.
    S(1, 'tab-awaiting'), S(2, 'review-card'), S(3, 'review-composer'), S(4, 'review-send', { optional: true }),
  ] },
  { id: 27, key: 'report-review', module: 'reviews', start: '/reviews', steps: [
    S(1, 'review-card'), S(2, 'review-report'), S(3, 'report-reason', { optional: true }), S(4, 'tab-reported'),
  ] },
  { id: 28, key: 'facility', module: 'settings', start: '/settings', steps: [
    S(1, 'settings-nav'), S(2, 'facility-preview'), S(3, 'branch-menu', { route: '/settings/branches' }), S(4, 'clinic-visible', { route: '/settings/clinics' }),
  ] },
  { id: 29, key: 'users-permissions', module: 'settings', start: '/settings/users', steps: [
    // Builder C: invite / permissions are the Section head's PageActions, which already carry page-primary / page-secondary.
    S(1, 'page-primary'), S(2, 'users-table'), S(3, 'page-secondary'), S(4, 'permissions-matrix', { route: '/settings/users/permissions' }),
  ] },
  { id: 30, key: 'contract-bank', module: 'settings', start: '/settings/contract', steps: [
    S(1, 'contract-rates'), S(2, 'bank-account', { route: '/settings/bank' }), S(3, 'bank-change'), S(4, 'bank-methods'),
  ] },
  { id: 31, key: 'booking-channels', module: 'settings', start: '/settings/channels', steps: [
    S(1, 'channel-card'), S(2, 'channel-branch'), S(3, 'channel-copy'),
  ] },
  { id: 32, key: 'notification-prefs', module: 'settings', start: '/settings/notifications', steps: [
    S(1, 'prefs-scope', { need: 'full' }), S(2, 'prefs-matrix'), S(3, 'prefs-quiet'),
  ] },
].map((t) => ({
  ...t,
  flow: t.key === 'firstDay' ? null : t.key,
  // Help shows minutes: ≤ 4 steps → 2, 5–6 → 3; firstDay 3 (Wave 6).
  minutes: t.key === 'firstDay' ? 3 : t.steps.length <= 4 ? 2 : 3,
}))
export const TOUR_BY_KEY = Object.fromEntries(TOURS.map((t) => [t.key, t]))
export const TOUR_KEYS = TOURS.map((t) => t.key)
export const STEP_COUNT = TOURS.reduce((n, t) => n + t.steps.length, 0)

/** Wave 6 keys (help/center.json, stored prefs.tours.pending) → registry keys (Q21). */
export const TOUR_ALIASES = { acceptBooking: 'reply-request', treatmentPlan: 'case-plan', dispatch: 'dispatch' }
export const normalizeTourKey = (key) => (typeof key === 'string' ? (TOUR_ALIASES[key] ?? key) : null)

/**
 * Route tokens (help.js resolveTourRoutes reads live data in the session's branch scope; no row → the step's route is
 * null and the engine shows it centred with «ما فيه … الحين، بس هنا بيطلع»):
 *   :booking       first upcoming confirmed booking (today or later)        → /bookings/<id>
 *   :case          first open case (draft / sent)                           → /bookings/cases/<id>
 *   :payCase       the case of the first pending payment code (else :case)  → /bookings/cases/<id>/pay
 *   :conflictWeek  Sunday of the nearest shift conflict from today (else this week)
 *   :assignedVisit first of today's 'assigned' visits                       → /home-care/visits/<id>
 *   :ownVisit      field: their first visit today; others: today's first visit
 *   :plan          first active care plan                                   → /home-care/plans/<id>
 *   :week          the week paid today (else the latest closed week)        → /finance/settlements/<week>
 *   :invoice       newest invoice                                           → /finance/invoices/<id>
 */
export const TOUR_TOKENS = ['booking', 'case', 'payCase', 'conflictWeek', 'assignedVisit', 'ownVisit', 'plan', 'week', 'invoice']
export const tokensOf = (href) => [...String(href ?? '').matchAll(/:([a-zA-Z]+)/g)].map((m) => m[1]).filter((k) => TOUR_TOKENS.includes(k))
/** Fill the :tokens of `href` from `values` ({ token: value|null }); any token without a value → null. */
export function fillRoute(href, values) {
  if (!href) return null
  let missing = false
  const out = href.replace(/:([a-zA-Z]+)/g, (m, k) => {
    if (!TOUR_TOKENS.includes(k)) return m
    const v = values?.[k]
    if (v == null) missing = true
    return v == null ? '' : encodeURIComponent(v)
  })
  return missing ? null : out
}

/**
 * Q18: a tour is listed for a role when its flow access is full or a DOING partial (open-case-only, request-only, own,
 * home-services); never for a 'read' partial. firstDay: everyone. `hiddenModules` (the session's) drops tours whose
 * module is hidden for the branch / role (shell and settings always stay).
 */
export const DOING_PARTIALS = ['open-case-only', 'request-only', 'own', 'home-services']
export function tourAccess(role, tour) {
  if (!role || !tour) return 'none'
  if (!tour.flow) return 'full'
  const a = access(role, tour.flow)
  return a === 'full' || DOING_PARTIALS.includes(a) ? a : 'none'
}
export function toursFor(role, { hiddenModules = [] } = {}) {
  return TOURS.filter((t) => tourAccess(role, t) !== 'none' && !hiddenModules.includes(t.module))
}
/** May `role` see this step? need 'full' → full access to the tour's flow; need <flow> → full access to that flow. */
export function stepAllowed(step, role, tour) {
  if (!step.need) return true
  if (step.need === 'full') return tour.flow ? access(role, tour.flow) === 'full' : true
  return access(role, step.need) === 'full'
}
/** The steps a role runs (partial users get the shorter list, Q18). */
export const stepsFor = (tour, role) => (tour ? tour.steps.filter((st) => stepAllowed(st, role, tour)) : [])

/**
 * Role badges of a tour (Q19): [{ role, scope }] — scope null for full, else the partial ('own', 'request-only', …).
 * Read partials are left out (they can't run it). firstDay → every role, scope null.
 */
export function tourRoles(key) {
  const t = TOUR_BY_KEY[normalizeTourKey(key)]
  if (!t) return []
  if (!t.flow) return ROLES.map((role) => ({ role, scope: null }))
  const f = FLOW_BY_KEY[t.flow]
  return ROLES.map((role) => ({ role, a: access(role, t.flow) }))
    .filter((x) => x.a === 'full' || DOING_PARTIALS.includes(x.a))
    .sort((a, b) => (a.a === 'full' ? 0 : 1) - (b.a === 'full' ? 0 : 1) || f.roles.indexOf(a.role) - f.roles.indexOf(b.role))
    .map((x) => ({ role: x.role, scope: x.a === 'full' ? null : x.a }))
}

/** Module order of the «كل الجولات» Sheet (Q20). */
export const TOUR_MODULES = ['shell', 'bookings', 'schedule', 'services', 'home-care', 'finance', 'reviews', 'settings']
/**
 * The Help card's 4 suggested tours per role (Q20): firstDay + 3 of the role's main work. Admin keeps the 4 drawn
 * rows (Figma: first day, accept a booking, treatment plan, dispatch). Missing / not allowed ones are topped up from
 * the role's other tours in registry order.
 */
export const SUGGESTED = {
  admin: ['firstDay', 'reply-request', 'case-plan', 'dispatch'],
  receptionist: ['firstDay', 'reply-request', 'check-in', 'new-booking'],
  doctor: ['firstDay', 'case-plan', 'no-show', 'reply-review'],
  coordinator: ['firstDay', 'dispatch', 'substitute', 'track-visit'],
  field: ['firstDay', 'visit-status', 'track-visit', 'leave-holidays'],
  accountant: ['firstDay', 'settlement', 'refund', 'invoices'],
}
export function suggestedFor(role, opts) {
  const mine = toursFor(role, opts)
  const keys = new Set(mine.map((t) => t.key))
  const picked = (SUGGESTED[role] ?? ['firstDay']).filter((k) => keys.has(k))
  for (const t of mine) if (picked.length < 4 && !picked.includes(t.key)) picked.push(t.key)
  return picked.slice(0, 4).map((k) => TOUR_BY_KEY[k])
}

/**
 * Per-user progress (Q22): users[].prefs.tours = { pending: key|null, step: index|null (into stepsFor), routes:
 * { [n]: href|null } (resolved at start), startedAt, done: { [key]: at }, dismissed: { [key]: at } }.
 * Wave 6 stored only { pending: <old key>, startedAt }: read through normalizeTourKey.
 */
export function tourProgress(prefs) {
  const t = prefs?.tours ?? {}
  const pending = normalizeTourKey(t.pending ?? null)
  return {
    pending: pending && TOUR_BY_KEY[pending] ? pending : null,
    step: Number.isInteger(t.step) ? t.step : pending ? 0 : null,
    routes: t.routes ?? null,
    startedAt: t.startedAt ?? null,
    done: t.done ?? {},
    dismissed: t.dismissed ?? {},
  }
}
