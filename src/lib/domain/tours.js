import { FLOW_BY_KEY, ROLES, access } from './roles'
import { SHELL_TOURS } from './tour-flows/shell'
import { BOOKINGS_TOURS } from './tour-flows/bookings'
import { SCHEDULE_TOURS } from './tour-flows/schedule'
import { SERVICES_TOURS } from './tour-flows/services'
import { HOME_CARE_TOURS } from './tour-flows/home-care'
import { FINANCE_TOURS } from './tour-flows/finance'
import { REVIEWS_TOURS } from './tour-flows/reviews'
import { SETTINGS_TOURS } from './tour-flows/settings'
import { TOURS as ALL_BOOKINGS } from './tour-flows-all/bookings'
import { TOURS as ALL_SCHEDULE } from './tour-flows-all/schedule'
import { TOURS as ALL_SERVICES } from './tour-flows-all/services'
import { TOURS as ALL_HOME_CARE } from './tour-flows-all/home-care'
import { TOURS as ALL_FINANCE } from './tour-flows-all/finance'
import { TOURS as ALL_REVIEWS } from './tour-flows-all/reviews'
import { TOURS as ALL_SETTINGS } from './tour-flows-all/settings'
import { TOURS as ALL_GENERAL } from './tour-flows-all/general'

/** V1.4 every-flow tours (ids ≥ 100), one file per module in tour-flows-all/ (docs/TOURS.md › Every-flow tours). */
export const MORE_GROUPS = {
  bookings: ALL_BOOKINGS,
  schedule: ALL_SCHEDULE,
  services: ALL_SERVICES,
  'home-care': ALL_HOME_CARE,
  finance: ALL_FINANCE,
  reviews: ALL_REVIEWS,
  settings: ALL_SETTINGS,
  general: ALL_GENERAL,
}
/** The 38 tours before V1.4 (ids 0–37): firstDay + one per flow. */
export const isCoreTour = (t) => t.id < 100

/**
 * Guided tours registry (v2, docs/TOURS.md; Wave 7 map §2.9, §6.3 for ids, roles and progress). Pure: the server
 * (help.js) and the client runner (components/portal/tours/**) both read it. Each module owns its list in
 * src/lib/domain/tour-flows/<module>.js, so module builders work in parallel.
 *
 * TOURS = 36 entries: `firstDay` (id 0) + one per flow (ids 1–32 = the DESIGN_LOG flow numbers, 33–35 = the v1.2 vehicle
 *   flows; key = the flow key).
 *   { id, key, module (shell|bookings|schedule|services|home-care|finance|reviews|settings), pages? (quick-tour page
 *     patterns: '/bookings', '/bookings/:id', '/settings/*'; default = the first step's route), minutes?, steps: [Step] }
 *   derived: flow (null for firstDay = everyone), start (the first step's route), minutes (from the step count).
 * Step (Supply v1.2 format, docs/TOURS.md):
 *   { key (copy key: tours › <tour key>.steps.<key>.{title,text,missing?}), route? (the page the step happens on; may
 *     hold a :token, resolved on the server at tour-start; the FIRST step must have one), target? (a data-tour id or a
 *     raw CSS selector), advanceOn ('click'|'input'|'route'|'open'|'gone'|'manual'), path? (route: the URL to wait for;
 *     may hold :tokens), selector? (open), match? (input: RegExp source), optional?, needs? ('full' = full access to the
 *     tour's flow, or another flow key that must be full: the step is left out otherwise), waitFor? (ms, default 6000),
 *     avoid?, placement? ('bottom'|'top'|'start'|'end') }
 */
export const TOURS = [
  ...SHELL_TOURS,
  ...BOOKINGS_TOURS,
  ...SCHEDULE_TOURS,
  ...SERVICES_TOURS,
  ...HOME_CARE_TOURS,
  ...FINANCE_TOURS,
  ...REVIEWS_TOURS,
  ...SETTINGS_TOURS,
  ...Object.values(MORE_GROUPS).flat(),
]
  .sort((x, y) => x.id - y.id)
  .map((t) => ({
    ...t,
    // Core tours: the flow of the same key. V1.4 tours name the flow they belong to (`flow`), which decides who runs them.
    flow: 'flow' in t ? t.flow : t.key === 'firstDay' ? null : t.key,
    read: !!t.read,
    shell: !!t.shell,
    start: t.steps[0]?.route ?? '/',
    // Help shows minutes: ≤ 4 steps → 2, 5–7 → 3, more → 4; firstDay 3 (Wave 6). A tour may set its own.
    minutes: t.minutes ?? (t.key === 'firstDay' ? 3 : t.steps.length <= 4 ? 2 : t.steps.length <= 7 ? 3 : 4),
  }))
export const TOUR_BY_KEY = Object.fromEntries(TOURS.map((t) => [t.key, t]))
export const TOUR_KEYS = TOURS.map((t) => t.key)
export const STEP_COUNT = TOURS.reduce((n, t) => n + t.steps.length, 0)

/** Wave 6 keys (help/center.json, stored prefs.tours.pending) → registry keys (Q21). */
export const TOUR_ALIASES = { acceptBooking: 'reply-request', treatmentPlan: 'case-plan', dispatch: 'dispatch' }
export const normalizeTourKey = (key) => (typeof key === 'string' ? (TOUR_ALIASES[key] ?? key) : null)

/**
 * Route tokens in a step's `route` / `path` (help.js tourPlan reads live data in the session's branch scope at
 * tour-start; no row → the step's route is null, `noRow` is set and the runner explains the step with
 * «ما فيه شي هنا الحين…» and carries on):
 *   :booking       first upcoming confirmed booking (today or later)        → /bookings/<id>
 *   :case          first open case (draft / sent)                           → /bookings/cases/<id>
 *   :payCase       the case of the first pending payment code (else :case)  → /bookings/cases/<id>/pay
 *   :conflictWeek  Sunday of the nearest shift conflict from today (else this week)
 *   :assignedVisit first of today's 'assigned' visits                       → /home-care/visits/<id>
 *   :ownVisit      field: their first visit today; others: today's first visit
 *   :plan          first active care plan                                   → /home-care/plans/<id>
 *   :week          the week paid today (else the latest closed week)        → /finance/settlements/<week>
 *   :invoice       newest invoice                                           → /finance/invoices/<id>
 *   :vehicle       v1.2: admin / coordinator → the first vehicle of the scope in service today (HC-01 on the seed);
 *                  field → their own vehicle today (D9), none → noRow        → /home-care/vehicles/<code>
 */
export const TOUR_TOKENS = ['booking', 'case', 'payCase', 'conflictWeek', 'assignedVisit', 'ownVisit', 'plan', 'week', 'invoice', 'vehicle']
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
  if (a === 'read' && tour.read) return 'read' // V1.4 read walk-through: a «يشوف بس» role runs it (its write steps carry needs)
  return a === 'full' || DOING_PARTIALS.includes(a) ? a : 'none'
}
export function toursFor(role, { hiddenModules = [] } = {}) {
  return TOURS.filter((t) => tourAccess(role, t) !== 'none' && !hiddenModules.includes(t.module))
}
/** May `role` run this step? needs 'full' → full access to the tour's flow; needs <flow> → full access to that flow. */
export function stepAllowed(step, role, tour) {
  if (!step.needs) return true
  if (step.needs === 'full') return tour.flow ? access(role, tour.flow) === 'full' : true
  return access(role, step.needs) === 'full'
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
    .filter((x) => x.a === 'full' || DOING_PARTIALS.includes(x.a) || (t.read && x.a === 'read'))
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
 * Per-user progress (Q22, kept in v2): users[].prefs.tours = { pending: key|null, step: index|null (into stepsFor),
 * routes: { [stepKey]: { route, path } } (resolved at start; Wave 7 stored { [n]: href|null }: read as stale and
 * re-planned), startedAt, done: { [key]: at }, dismissed: { [key]: at } }.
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
    runId: t.runId ?? null,
    done: t.done ?? {},
    dismissed: t.dismissed ?? {},
  }
}

/**
 * The tour module of a page (user menu «جولة سريعة», like Nabdi Supply's account menu), or null on pages without one
 * (Dashboard, notifications, Help). Booking cases (/bookings/cases/…) are part of Bookings.
 */
export const PAGE_TOUR_MODULES = ['bookings', 'schedule', 'services', 'home-care', 'finance', 'reviews', 'settings']
export function pageTourModule(pathname) {
  const first = String(pathname ?? '/').split('?')[0].split('/').filter(Boolean)[0]
  return PAGE_TOUR_MODULES.includes(first) ? first : null
}

/**
 * User menu «جولة سريعة» on every page (no trip to Help): the flows of this page's module the user can run
 * (`available` = toursFor keys), in registry order, plus tours that start on this very page, with the page's own tour
 * (`first`, from tourForPage) on top. Pages without a module get `fallback` (the role's suggested tours) plus the tours
 * that start there; so do module pages where the role runs none of the module's flows (a receptionist on Services).
 */
export function sectionTours(pathname, available = TOUR_KEYS, first = null, fallback = []) {
  const mod = pageTourModule(pathname)
  const path = String(pathname ?? '/').split('?')[0].replace(/\/+$/, '') || '/'
  const startsHere = (t) => {
    const r = t.steps[0]?.route?.split('?')[0]
    return !!r && !r.includes(':') && r === path
  }
  const ok = TOURS.filter((t) => available.includes(t.key) && !t.shell)
  const own = mod ? ok.filter((t) => t.module === mod || startsHere(t)).map((t) => t.key) : []
  const list = own.length
    ? own
    : [...fallback.filter((k) => available.includes(k)), ...ok.filter((t) => startsHere(t) && !fallback.includes(t.key)).map((t) => t.key)]
  return first && list.includes(first) ? [first, ...list.filter((k) => k !== first)] : list
}

/**
 * V1.4 «جولة سريعة» groups (like Supply v1.5): { here, section, shell } tour keys.
 *   here    = tours whose `pages` name this page exactly (else, when none does, a matching pattern), the page's own tour
 *             (`first`) on top; on pages without a module (Dashboard, notifications, Help): the tours that start there.
 *   section = the rest of the page's module (sectionTours: registry order; the role's suggested tours off-module).
 *   shell   = app-wide tours (`shell: true`) the user can run.
 */
export function quickTourGroups(pathname, available = TOUR_KEYS, first = null, fallback = []) {
  const path = String(pathname ?? '/').split('?')[0].replace(/\/+$/, '') || '/'
  const ok = TOURS.filter((t) => available.includes(t.key))
  const exactPage = (p) => !p.includes(':') && !p.endsWith('*')
  const onPattern = (p) => {
    const re = new RegExp(`^${p.replace(/\/+$/, '').replace(/[.?+^$|()[\]{}]/g, '\\$&').replace(/:[a-zA-Z]+/g, '[^/]+').replace(/\*$/, '.*')}$`)
    return re.test(path)
  }
  const pagesOf = (t) => t.pages ?? (t.steps[0]?.route ? [t.steps[0].route.split('?')[0]] : [])
  const body = ok.filter((t) => !t.shell)
  let here = body.filter((t) => pagesOf(t).some((p) => exactPage(p) && (p.replace(/\/+$/, '') || '/') === path)).map((t) => t.key)
  if (!here.length) here = body.filter((t) => pagesOf(t).some((p) => !exactPage(p) && onPattern(p))).map((t) => t.key)
  if (first && available.includes(first) && !TOUR_BY_KEY[first]?.shell) here = [first, ...here.filter((k) => k !== first)]
  const section = sectionTours(pathname, available, null, fallback).filter((k) => !here.includes(k))
  const shell = ok.filter((t) => t.shell).map((t) => t.key)
  return { here, section, shell }
}
