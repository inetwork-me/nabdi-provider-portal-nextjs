// Page tops for every portal route (WAVE1_MAP §2, word for word from Figma; copy lives in messages/<locale>/<ns>.json).
// One table drives the page, its loading.jsx and its error.jsx, so the crumbs, tabs row and page actions stay visible
// in every state (WAVE1_MAP §3).
//
// Route  = { path, module, tab?, crumbs?, actions? }   path segments starting with ':' are params.
// Crumbs = the trail AFTER Home › Module: { label: '<key in ns>', values?, href? } or { param: 'id' } (the URL value,
//          replaced by the page's `crumbLabel` when it knows the record name). The last crumb is the page title.
// Action = { label: '<key in ns>', icon?, compactIcon?, href?, flow?, need? } — flow = roles.js FLOWS key; need 'any'
//          lets a partial right through (e.g. «أضف إجازة» for request-only roles). No href → «coming in a later wave».
// Tabs that are routes navigate (href); Reviews / Notifications tabs are `?tab=` (query: true).

export const MODULES = {
  bookings: {
    ns: 'bookings',
    href: '/bookings',
    icon: 'calendar-2',
    tabs: [
      { value: 'requests', label: 'tabs.requests', href: '/bookings' },
      { value: 'calendar', label: 'tabs.calendar', href: '/bookings/calendar' },
      { value: 'list', label: 'tabs.list', href: '/bookings/list' },
      { value: 'checkIns', label: 'tabs.checkIns', href: '/bookings/check-ins' },
    ],
    empty: { icon: 'calendar-tick', href: '/bookings/calendar' },
    // FIGMA (31:12385): one outline «جرّب مرة ثانية», no Contact support.
    errorRetryOnly: true,
    skeleton: 'rows',
  },
  schedule: {
    ns: 'schedule',
    href: '/schedule',
    icon: 'calendar-tick',
    // Tab visibility (Wave 3 review S1): a tab shows only when the role can open its flow (`need` as for actions).
    // Admin: all · doctor: Working days + Rules (read-only) + Leave · everyone else: Leave only. The routes of hidden
    // tabs redirect to /schedule/leave (see schedule/tabs.js).
    tabs: [
      { value: 'workingDays', label: 'tabs.workingDays', href: '/schedule', flow: 'working-days', need: 'any' },
      { value: 'staff', label: 'tabs.staff', href: '/schedule/staff', flow: 'staff-schedules' },
      { value: 'rules', label: 'tabs.rules', href: '/schedule/rules', flow: 'slot-rules', need: 'any' },
      { value: 'leave', label: 'tabs.leave', href: '/schedule/leave', flow: 'leave-holidays', need: 'any' },
    ],
    empty: { icon: 'calendar', flow: 'staff-schedules' },
    statesPrimaryOnly: true, // the state frames show only «أضف دوام»
    skeleton: 'table7',
  },
  services: {
    ns: 'services',
    href: '/services',
    icon: 'tag',
    tabs: [
      { value: 'mine', label: 'tabs.mine', href: '/services' },
      { value: 'pending', label: 'tabs.pending', href: '/services/pending' },
      { value: 'log', label: 'tabs.log', href: '/services/log' },
    ],
    empty: { icon: 'tag', flow: 'edit-service', need: 'any' },
    statesPrimaryOnly: true, // the state frames show only «أضف خدمة» (no export)
    skeleton: 'table8',
  },
  'home-care': {
    ns: 'homeCare',
    href: '/home-care',
    icon: 'routing-2',
    // Tab visibility (Wave 4 map §9): admin / coordinator all · field Visits (own visits only) · doctor Care plans.
    // The routes of hidden tabs redirect to the first allowed tab (requireHomeCareTab in src/lib/server/homecare.js).
    tabs: [
      { value: 'dispatch', label: 'tabs.dispatch', href: '/home-care', flow: 'dispatch' },
      { value: 'visits', label: 'tabs.visits', href: '/home-care/visits', flow: 'track-visit', need: 'any' },
      { value: 'plans', label: 'tabs.plans', href: '/home-care/plans', flow: 'care-plans', need: 'any' },
      { value: 'practitioners', label: 'tabs.practitioners', href: '/home-care/practitioners', flow: 'practitioners' },
      // v1.2 (D9): full vehicle access only — field users reach their own vehicle from their visit.
      { value: 'vehicles', label: 'tabs.vehicles', href: '/home-care/vehicles', flow: 'vehicle-kit-check' },
    ],
    empty: { icon: 'home-2', href: '/home-care/plans' },
    skeleton: 'homeCare',
  },
  finance: {
    ns: 'finance',
    href: '/finance',
    icon: 'wallet-money',
    // Tab visibility (Wave 5 map §9): admin / accountant all · receptionist Invoices only. The routes of hidden tabs
    // redirect to the first allowed tab (requireFinanceTab in src/lib/server/finance.js).
    tabs: [
      { value: 'settlements', label: 'tabs.settlements', href: '/finance', flow: 'settlement' },
      { value: 'invoices', label: 'tabs.invoices', href: '/finance/invoices', flow: 'invoices' },
      { value: 'payments', label: 'tabs.payments', href: '/finance/payments', flow: 'refund' },
      { value: 'statements', label: 'tabs.statements', href: '/finance/statements', flow: 'reports' },
    ],
    empty: { icon: 'wallet-money', href: '/finance/invoices' },
    skeleton: 'finance',
  },
  reviews: {
    ns: 'reviews',
    href: '/reviews',
    icon: 'star-1',
    query: true,
    // Wave 5 map §9: admin all three · doctor (reply-review 'own') All + Awaiting on their own reviews; no Reported.
    tabs: [
      { value: 'all', label: 'tabs.all', href: '/reviews', flow: 'reply-review', need: 'any' },
      { value: 'awaiting', label: 'tabs.awaiting', href: '/reviews?tab=awaiting', flow: 'reply-review', need: 'any' },
      { value: 'reported', label: 'tabs.reported', href: '/reviews?tab=reported', flow: 'report-review' },
    ],
    // Brief §5d: Reviews empty → Settings › Facility (the Nabdi profile preview).
    empty: { icon: 'star-1', href: '/settings' },
    skeleton: 'reviews',
  },
  notifications: {
    ns: 'notifications',
    href: '/notifications',
    icon: 'notification',
    query: true,
    tabs: [
      { value: 'all', label: 'tabs.all', href: '/notifications' },
      { value: 'unread', label: 'tabs.unread', href: '/notifications?tab=unread', count: 'notifications' },
    ],
    empty: { icon: 'notification', href: '/settings/notifications' },
    skeleton: 'rows', // not drawn (inferred)
  },
  settings: {
    ns: 'settings',
    href: '/settings',
    icon: 'setting-2',
    skeleton: 'settings',
  },
  help: {
    ns: 'help',
    href: '/help',
    icon: 'message-question',
    skeleton: 'cards', // not drawn (inferred)
  },
}

const A = {
  newBooking: { label: 'actions.newBooking', icon: 'add', href: '/bookings/new', flow: 'new-booking' },
  bookingsExport: { label: 'actions.export' },
  addService: { label: 'actions.addService', icon: 'add', flow: 'edit-service', need: 'any' },
  // Not a create: assigning stays enabled while a branch closes down Home care (v1.1 decision 5).
  autoAssign: { label: 'actions.autoAssign', icon: 'magic-star', flow: 'dispatch' },
  downloadStatement: { label: 'actions.downloadStatement', icon: 'document-download', flow: 'reports' },
}
const BOOKINGS_TABS = { export: A.bookingsExport, primary: A.newBooking }

export const ROUTES = [
  // Bookings (A 5:2)
  { path: '/bookings', module: 'bookings', tab: 'requests', actions: BOOKINGS_TABS },
  { path: '/bookings/calendar', module: 'bookings', tab: 'calendar', actions: BOOKINGS_TABS },
  { path: '/bookings/list', module: 'bookings', tab: 'list', actions: BOOKINGS_TABS },
  { path: '/bookings/check-ins', module: 'bookings', tab: 'checkIns', actions: BOOKINGS_TABS },
  { path: '/bookings/new', module: 'bookings', crumbs: [{ label: 'crumbs.new' }] },
  {
    path: '/bookings/cases/:id/pay',
    module: 'bookings',
    crumbs: [{ label: 'crumbs.case', values: ['id'], href: '/bookings/cases/:id' }, { label: 'crumbs.pay' }],
  },
  {
    path: '/bookings/cases/:id',
    module: 'bookings',
    crumbs: [{ label: 'crumbs.case', values: ['id'] }],
    actions: {
      secondary: { label: 'actions.saveDraft', flow: 'case-plan' },
      primary: { label: 'actions.sendPlan', icon: 'send-2', flow: 'case-plan' },
    },
  },
  {
    path: '/bookings/:id',
    module: 'bookings',
    crumbs: [{ param: 'id' }],
    actions: {
      secondary: { label: 'actions.reschedule', icon: 'calendar', flow: 'reschedule-cancel' },
      primary: { label: 'actions.checkIn', icon: 'tick-circle', flow: 'check-in' },
    },
  },

  // Schedule (B 2003:2)
  { path: '/schedule', module: 'schedule', tab: 'workingDays', actions: { primary: { label: 'actions.saveChanges', icon: 'tick-circle', flow: 'working-days' } } },
  {
    path: '/schedule/staff',
    module: 'schedule',
    tab: 'staff',
    actions: {
      secondary: { label: 'actions.copyLastWeek', icon: 'copy', flow: 'staff-schedules' },
      primary: { label: 'actions.addShift', icon: 'add', flow: 'staff-schedules' },
    },
  },
  { path: '/schedule/rules', module: 'schedule', tab: 'rules', actions: { primary: { label: 'actions.saveRules', icon: 'tick-circle', flow: 'slot-rules' } } },
  {
    path: '/schedule/leave',
    module: 'schedule',
    tab: 'leave',
    actions: {
      secondary: { label: 'actions.addHoliday', icon: 'calendar-1', flow: 'leave-holidays' },
      primary: { label: 'actions.addLeave', icon: 'add', flow: 'leave-holidays', need: 'any' },
    },
  },
  {
    path: '/schedule/staff/:id',
    module: 'schedule',
    crumbs: [{ param: 'id' }],
    actions: {
      secondary: { label: 'actions.addLeave', icon: 'calendar-1', flow: 'leave-holidays', need: 'any' },
      primary: { label: 'actions.editShifts', icon: 'edit-2', flow: 'staff-schedules' },
    },
  },

  // Services (B 2003:3)
  { path: '/services', module: 'services', tab: 'mine', actions: { export: { label: 'actions.exportList' }, primary: A.addService } },
  { path: '/services/pending', module: 'services', tab: 'pending', actions: { primary: A.addService } },
  { path: '/services/log', module: 'services', tab: 'log', actions: { export: { label: 'actions.exportLog' }, primary: A.addService } },
  {
    path: '/services/:id',
    module: 'services',
    crumbs: [{ param: 'id' }],
    actions: {
      secondary: { label: 'actions.hideService', icon: 'eye-slash', flow: 'hide-service' },
      primary: { label: 'actions.editService', icon: 'edit-2', flow: 'edit-service', need: 'any' },
    },
  },

  // Home care (B 2003:4)
  { path: '/home-care', module: 'home-care', tab: 'dispatch', actions: { primary: A.autoAssign } },
  { path: '/home-care/visits', module: 'home-care', tab: 'visits', actions: { export: { label: 'actions.export', flow: 'track-visit' }, primary: A.autoAssign } },
  { path: '/home-care/plans', module: 'home-care', tab: 'plans', actions: { primary: { label: 'actions.newPlan', icon: 'add', flow: 'care-plans', create: 'home-care' } } },
  {
    path: '/home-care/practitioners',
    module: 'home-care',
    tab: 'practitioners',
    actions: { primary: { label: 'actions.addPractitioner', icon: 'user-add', flow: 'practitioners', create: 'home-care' } },
  },
  // v1.2 vehicles (B 2068:12687, 2070:13473). Detail: primary = kit check (field too, own vehicle), secondary = edit.
  { path: '/home-care/vehicles', module: 'home-care', tab: 'vehicles', actions: { primary: { label: 'actions.addVehicle', icon: 'add', flow: 'vehicle-add', create: 'home-care' } } },
  {
    path: '/home-care/vehicles/:code',
    module: 'home-care',
    crumbs: [{ param: 'code' }],
    actions: {
      secondary: { label: 'actions.editVehicle', icon: 'edit-2', flow: 'vehicle-add' },
      primary: { label: 'actions.kitCheck', icon: 'task-square', compactIcon: 'task-square', flow: 'vehicle-kit-check', need: 'any' },
    },
  },
  {
    path: '/home-care/visits/:id',
    module: 'home-care',
    crumbs: [{ param: 'id' }],
    actions: {
      secondary: { label: 'actions.cancelVisit', icon: 'close-circle', flow: 'dispatch' },
      primary: { label: 'actions.changePractitioner', icon: 'arrow-swap-horizontal', flow: 'substitute' },
    },
  },
  {
    path: '/home-care/plans/:id',
    module: 'home-care',
    crumbs: [{ param: 'id' }],
    actions: {
      // Wave 4 map §1.1: Pause = timer-1; Edit plan carries edit-2 at 1440 too. A paused plan's page swaps the
      // secondary for «رجّع الخطة» (actions.resumePlan, builder C, client side).
      secondary: { label: 'actions.pausePlan', icon: 'timer-1', flow: 'care-plans' },
      primary: { label: 'actions.editPlan', icon: 'edit-2', compactIcon: 'edit-2', flow: 'care-plans' },
    },
  },

  // Finance (C 2002:2)
  { path: '/finance', module: 'finance', tab: 'settlements', actions: { primary: A.downloadStatement } },
  { path: '/finance/invoices', module: 'finance', tab: 'invoices', actions: { primary: A.downloadStatement } },
  { path: '/finance/payments', module: 'finance', tab: 'payments', actions: { primary: A.downloadStatement } },
  { path: '/finance/statements', module: 'finance', tab: 'statements', actions: { primary: A.downloadStatement } },
  {
    path: '/finance/settlements/:id',
    module: 'finance',
    crumbs: [{ param: 'id' }],
    actions: {
      secondary: { label: 'actions.reportIssue', icon: 'message-question', flow: 'settlement' },
      primary: { label: 'actions.downloadPdf', icon: 'document-download', compactIcon: 'document-download', flow: 'settlement' },
    },
  },
  {
    path: '/finance/invoices/:id',
    module: 'finance',
    crumbs: [{ param: 'id' }],
    actions: {
      secondary: { label: 'actions.refund', icon: 'refresh', flow: 'refund' },
      primary: { label: 'actions.sendToPatient', icon: 'send-2', flow: 'invoices' },
    },
  },

  // Reviews (C 2002:3) — no page actions
  { path: '/reviews', module: 'reviews', tab: 'all' },

  // Settings (C 2002:4) — no tabs row; section actions live in the in-content Section head
  { path: '/settings/users/permissions', module: 'settings', crumbs: [{ label: 'crumbs.permissions' }] },
  { path: '/settings', module: 'settings' },
  { path: '/settings/:section', module: 'settings' },

  // Notifications + Help (C 2002:4)
  {
    path: '/notifications',
    module: 'notifications',
    tab: 'all',
    actions: {
      secondary: { label: 'actions.settings', icon: 'setting-2', href: '/settings/notifications' },
      primary: { label: 'actions.markAllRead', icon: 'tick-circle' },
    },
  },
  {
    path: '/help',
    module: 'help',
    // Q19: «جولة سريعة» starts the first-day tour (help/tour-start; Wave 7 runs it), wired by builder C.
    actions: { secondary: { label: 'actions.quickTour', icon: 'video' }, primary: { label: 'actions.contactSupport', icon: 'headphone' } },
  },
]

/** pathname (locale stripped) → { route, params } or null. */
export function matchRoute(pathname) {
  const parts = (pathname || '/').split('/').filter(Boolean)
  for (const route of ROUTES) {
    const pat = route.path.split('/').filter(Boolean)
    if (pat.length !== parts.length) continue
    const params = {}
    let ok = true
    for (let i = 0; i < pat.length; i++) {
      if (pat[i].startsWith(':')) params[pat[i].slice(1)] = decodeURIComponent(parts[i])
      else if (pat[i] !== parts[i]) {
        ok = false
        break
      }
    }
    if (ok) return { route, params }
  }
  return null
}

/**
 * A detail page's list (2026-12-28 404 fix): the branch switcher, used on a record page, opens this instead — the record
 * may not be in the new branch. '/bookings/NB-1' → '/bookings', '/bookings/cases/C-1/pay' → '/bookings/cases',
 * '/home-care/vehicles/HC-01' → '/home-care/vehicles'. Not a detail page → null.
 */
export function listPathOf(pathname) {
  const hit = matchRoute(pathname)
  if (!hit) return null
  const pat = hit.route.path.split('/').filter(Boolean)
  const at = pat.findIndex((p) => p === ':id' || p === ':code') // record ids (not /settings/:section)
  if (at < 0) return null
  const prefix = `/${pat.slice(0, at).join('/')}`
  return matchRoute(prefix) ? prefix : `/${pat[0]}`
}

/** '/bookings/cases/:id' + { id } → '/bookings/cases/NB-C-2207'. */
export function fillPath(path, params = {}) {
  return path.replace(/:(\w+)/g, (_, k) => encodeURIComponent(params[k] ?? ''))
}

/** The portal module a link goes to ('/bookings/new' → 'bookings'), for the hidden-module check. */
export function moduleOfHref(href) {
  const first = String(href || '').split(/[?#]/)[0].split('/').filter(Boolean)[0]
  return first && MODULES[first] ? first : null
}
