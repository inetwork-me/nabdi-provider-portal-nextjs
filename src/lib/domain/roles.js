/**
 * Roles, the 32 flows (DESIGN_LOG "Flow → roles") and module visibility (brief §6g).
 * One source for: role-only actions (disabled + tooltip), guided tours (listed only for roles that can run them,
 * with role labels) and the sidebar (a module a role has no flow in is hidden; a module switched off for the
 * branch is hidden). Hiding never breaks a flow: open bookings, visits and settlements carry on.
 */
export const ROLES = ['admin', 'receptionist', 'doctor', 'coordinator', 'field', 'accountant']

// Settings › Users table wording (C 2023:2083). A user's own `title` (e.g. «مديرة النظام», «ممارسة ميدانية») wins.
export const ROLE_LABELS = {
  admin: { ar: 'مدير النظام', en: 'Admin' },
  receptionist: { ar: 'استقبال', en: 'Front desk' },
  doctor: { ar: 'طبيب', en: 'Doctor' },
  coordinator: { ar: 'منسق رعاية منزلية', en: 'Home care coordinator' },
  field: { ar: 'ممارس ميداني', en: 'Field practitioner' },
  accountant: { ar: 'محاسب', en: 'Accountant' },
}

const ALL = ROLES
/**
 * Flows: id (1–32, the log's numbering), key, module, roles (full access), partial ({ role: scope }) where the log
 * gives a narrower right: 'open-case-only', 'request-only', 'home-services', 'own', 'read'.
 */
export const FLOWS = [
  { id: 1, key: 'pause-bookings', module: 'shell', roles: ['admin'] },
  { id: 2, key: 'reply-request', module: 'bookings', roles: ['admin', 'receptionist'] },
  { id: 3, key: 'new-booking', module: 'bookings', roles: ['admin', 'receptionist'] },
  { id: 4, key: 'reschedule-cancel', module: 'bookings', roles: ['admin', 'receptionist'] },
  { id: 5, key: 'check-in', module: 'bookings', roles: ['admin', 'receptionist'] },
  { id: 6, key: 'no-show', module: 'bookings', roles: ['admin', 'receptionist', 'doctor'] },
  { id: 7, key: 'case-plan', module: 'bookings', roles: ['admin', 'doctor'], partial: { receptionist: 'open-case-only' } },
  { id: 8, key: 'pay-at-clinic', module: 'bookings', roles: ['admin', 'receptionist', 'accountant'] },
  // Wave 3: the Wave 1 permissions matrix gives doctors «يشوف بس» on working days + booking rules, and doctors /
  // accountants «يشوف بس» on services & prices → 'read' partials (open the tabs read-only; every write needs full).
  { id: 9, key: 'working-days', module: 'schedule', roles: ['admin'], partial: { doctor: 'read' } },
  { id: 10, key: 'staff-schedules', module: 'schedule', roles: ['admin'] },
  { id: 11, key: 'slot-rules', module: 'schedule', roles: ['admin'], partial: { doctor: 'read' } },
  { id: 12, key: 'leave-holidays', module: 'schedule', roles: ['admin'], partial: { receptionist: 'request-only', doctor: 'request-only', coordinator: 'request-only', field: 'request-only', accountant: 'request-only' } },
  { id: 13, key: 'schedule-conflict', module: 'schedule', roles: ['admin'] },
  { id: 14, key: 'edit-service', module: 'services', roles: ['admin'], partial: { coordinator: 'home-services', doctor: 'read', accountant: 'read' } },
  { id: 15, key: 'hide-service', module: 'services', roles: ['admin', 'coordinator'] },
  { id: 16, key: 'dispatch', module: 'home-care', roles: ['admin', 'coordinator'] },
  { id: 17, key: 'substitute', module: 'home-care', roles: ['admin', 'coordinator'] },
  { id: 18, key: 'track-visit', module: 'home-care', roles: ['admin', 'coordinator'], partial: { field: 'own' } },
  { id: 19, key: 'visit-status', module: 'home-care', roles: ['field'] },
  { id: 20, key: 'care-plans', module: 'home-care', roles: ['admin', 'coordinator', 'doctor'] },
  { id: 21, key: 'practitioners', module: 'home-care', roles: ['admin', 'coordinator'] },
  { id: 22, key: 'settlement', module: 'finance', roles: ['admin', 'accountant'] },
  { id: 23, key: 'invoices', module: 'finance', roles: ['admin', 'receptionist', 'accountant'] },
  { id: 24, key: 'refund', module: 'finance', roles: ['admin', 'accountant'] },
  { id: 25, key: 'reports', module: 'finance', roles: ['admin', 'accountant'] },
  { id: 26, key: 'reply-review', module: 'reviews', roles: ['admin'], partial: { doctor: 'own' } },
  { id: 27, key: 'report-review', module: 'reviews', roles: ['admin'] },
  { id: 28, key: 'facility', module: 'settings', roles: ['admin'] },
  { id: 29, key: 'users-permissions', module: 'settings', roles: ['admin'] },
  { id: 30, key: 'contract-bank', module: 'settings', roles: ['admin'], partial: { accountant: 'read' } },
  { id: 31, key: 'booking-channels', module: 'settings', roles: ['admin'] },
  { id: 32, key: 'notification-prefs', module: 'settings', roles: ['admin'], partial: { receptionist: 'own', doctor: 'own', coordinator: 'own', field: 'own', accountant: 'own' } },
]
export const FLOW_BY_KEY = Object.fromEntries(FLOWS.map((f) => [f.key, f]))

/**
 * Access of a role to a flow: 'full' | <partial scope> | 'none'. A branch manager is an admin scoped to one branch
 * (the branch scoping is in the session, not here).
 */
export function access(role, flowKey) {
  const f = FLOW_BY_KEY[flowKey]
  if (!f || !role) return 'none'
  if (f.roles.includes(role)) return 'full'
  return f.partial?.[role] ?? 'none'
}
export const can = (role, flowKey) => access(role, flowKey) === 'full'
/** May write in the flow: full, or a partial scope other than 'read' (e.g. coordinator 'home-services'). */
export const canWrite = (role, flowKey) => {
  const a = access(role, flowKey)
  return a !== 'none' && a !== 'read'
}

/** Roles listed on a flow's tour (full + partial), for the role labels. */
export const flowRoles = (flowKey) => {
  const f = FLOW_BY_KEY[flowKey]
  return f ? [...f.roles, ...Object.keys(f.partial ?? {})] : []
}

/** Modules every role keeps (the shell needs them). */
export const ALWAYS_ON = ['dashboard', 'notifications', 'settings', 'help']
/** Modules a role can lose (no flow in them); the shell modules above always stay. */
export const ROLE_MODULES = ['bookings', 'schedule', 'home-care', 'services', 'finance', 'reviews']
/**
 * Modules that can be switched off per branch: the Add branch sheet (C 2029:7524) draws only Home care and
 * Services & prices as checkboxes; Bookings & cases is «أساسية · ما تنقفل» (checked + disabled).
 */
export const SWITCHABLE = ['home-care', 'services']

/** Modules a role has at least one flow in (plus the always-on ones). */
export function roleModules(role) {
  const mods = new Set(ALWAYS_ON)
  for (const f of FLOWS) if (f.module !== 'shell' && access(role, f.key) !== 'none') mods.add(f.module)
  return mods
}

/**
 * Hidden modules for the sidebar and tabs: switched off for the branch, or no flow for the role.
 * An unknown role (null) fails closed: only the always-on modules.
 */
export function hiddenModulesFor({ branch, role }) {
  const visible = role ? roleModules(role) : new Set(ALWAYS_ON)
  const off = new Set((branch?.modulesOff ?? []).filter((m) => SWITCHABLE.includes(m)))
  return ROLE_MODULES.filter((m) => off.has(m) || !visible.has(m))
}
