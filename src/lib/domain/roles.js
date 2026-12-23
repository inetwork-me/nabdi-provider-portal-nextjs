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
 * Flows: id (1–32, the log's numbering; 33–35 v1.2 vehicles; 36–37 v1.3 cancel with options), key, module, roles (full access), partial ({ role: scope }) where the log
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
  // v1.2 vehicles (brief §8; ids = the tour ids 33–35). vehicle-add = view + manage (add, edit, out of service, reorder
  // route); vehicle-change = change a visit's vehicle; vehicle-kit-check = the kit check (field: their own vehicle
  // today, read-only otherwise). Receptionist, doctor and accountant get none of them (no Vehicles tab, no columns).
  { id: 33, key: 'vehicle-add', module: 'home-care', roles: ['admin', 'coordinator'] },
  { id: 34, key: 'vehicle-change', module: 'home-care', roles: ['admin', 'coordinator'] },
  { id: 35, key: 'vehicle-kit-check', module: 'home-care', roles: ['admin', 'coordinator'], partial: { field: 'own' } },
  // v1.3 Cancel with options (ids = the tour ids 36–37): suggest another time / cancel with a refund destination /
  // withdraw. bookings.offerTimes + bookings.cancel → offer-time-booking (Settings row «حجز وتعديل وإلغاء المواعيد»);
  // visits.offerTimes + visits.cancel → offer-time-visit (row «توزيع الزيارات المنزلية»).
  { id: 36, key: 'offer-time-booking', module: 'bookings', roles: ['admin', 'receptionist'] },
  { id: 37, key: 'offer-time-visit', module: 'home-care', roles: ['admin', 'coordinator'] },
]
export const FLOW_BY_KEY = Object.fromEntries(FLOWS.map((f) => [f.key, f]))

/**
 * Access of a role to a flow: 'full' | <partial scope> | 'none'. A branch manager is an admin scoped to one branch
 * (the branch scoping is in the session, not here).
 */
export function access(role, flowKey) {
  const f = FLOW_BY_KEY[flowKey]
  if (!f || !role) return 'none'
  const o = OVERRIDES?.[role]?.[flowKey]
  if (o) return o
  return baseAccess(role, flowKey)
}
/** roles.js alone (no saved matrix): the defaults the permissions matrix is seeded from. */
export function baseAccess(role, flowKey) {
  const f = FLOW_BY_KEY[flowKey]
  if (!f || !role) return 'none'
  if (f.roles.includes(role)) return 'full'
  return f.partial?.[role] ?? 'none'
}

// ── Permissions matrix override layer (Wave 6 Q4) ─────────────────────────────────────────────────────────────────
/**
 * The 16 rows of Settings › Permissions (C 2023:3663) → the roles.js flows each one governs (map §6.5). Flows not in
 * the matrix (pause-bookings, care-plans, notification-prefs) are never overridden. `leave` rows share leave-holidays:
 * request-leave = the 'request-only' partial, approve-leave = full.
 */
export const PERMISSION_ROWS = [
  { key: 'reply-requests', group: 'bookings', flows: ['reply-request'] },
  { key: 'book-change-cancel', group: 'bookings', flows: ['new-booking', 'reschedule-cancel', 'offer-time-booking'] },
  { key: 'check-in-no-show', group: 'bookings', flows: ['check-in', 'no-show'] },
  { key: 'case-plan', group: 'bookings', flows: ['case-plan'] },
  { key: 'working-days-rules', group: 'schedule', flows: ['working-days', 'slot-rules', 'staff-schedules'] },
  { key: 'request-leave', group: 'schedule', flows: ['leave-holidays'], leave: 'request' },
  { key: 'approve-leave', group: 'schedule', flows: ['leave-holidays'], leave: 'approve' },
  { key: 'services-prices', group: 'services-home-care', flows: ['edit-service', 'hide-service'] },
  { key: 'dispatch', group: 'services-home-care', flows: ['dispatch', 'substitute', 'practitioners', 'offer-time-visit'] },
  { key: 'visit-status', group: 'services-home-care', flows: ['visit-status', 'track-visit'] },
  // v1.2: vehicles.view + vehicles.manage + vehicles.reorder + visits.changeVehicle → 'vehicles'; vehicles.kitCheck → 'vehicle-kit-check'.
  { key: 'vehicles', group: 'services-home-care', flows: ['vehicle-add', 'vehicle-change'] },
  { key: 'vehicle-kit-check', group: 'services-home-care', flows: ['vehicle-kit-check'] },
  { key: 'settlements', group: 'finance-reviews', flows: ['settlement', 'reports'] },
  { key: 'refunds', group: 'finance-reviews', flows: ['refund'] },
  { key: 'invoices', group: 'finance-reviews', flows: ['invoices', 'pay-at-clinic'] },
  { key: 'reply-reviews', group: 'finance-reviews', flows: ['reply-review', 'report-review'] },
  { key: 'users-permissions', group: 'settings', flows: ['users-permissions', 'facility', 'booking-channels'] },
  { key: 'contract-bank', group: 'settings', flows: ['contract-bank'] },
]
export const PERMISSION_ROW_BY_KEY = Object.fromEntries(PERMISSION_ROWS.map((r) => [r.key, r]))
export const PERMISSION_LEVELS = ['can', 'view', 'none']
/** The admin column is locked to «يقدر» (perms.desc «صلاحيات المدير كاملة وما تتعدل»). */
export const EDITABLE_ROLES = ROLES.filter((r) => r !== 'admin')
const WRITE_PARTIALS = ['own', 'request-only', 'home-services', 'open-case-only']

/**
 * The matrix cell roles.js gives today (the seed and «رجّع الافتراضي»): none when every flow is none; can when any flow
 * is full; else view. Leave rows: request = any access to leave-holidays; approve = full.
 */
export function defaultCell(role, rowKey) {
  const row = PERMISSION_ROW_BY_KEY[rowKey]
  if (!row) return 'none'
  if (role === 'admin') return 'can'
  const levels = row.flows.map((f) => baseAccess(role, f))
  if (row.leave === 'request') return levels[0] !== 'none' ? 'can' : 'none'
  if (row.leave === 'approve') return levels[0] === 'full' ? 'can' : 'none'
  if (levels.every((l) => l === 'none')) return 'none'
  return levels.includes('full') ? 'can' : 'view'
}
/** { [rowKey]: { [role]: level } } of the defaults. */
export const defaultMatrix = () => Object.fromEntries(PERMISSION_ROWS.map((r) => [r.key, Object.fromEntries(ROLES.map((role) => [role, defaultCell(role, r.key)]))]))

/** «يشوف بس» on a flow: the flow's write partial when it has one (own, request-only, home-services, open-case-only), else read. */
function viewScope(flowKey) {
  const p = Object.values(FLOW_BY_KEY[flowKey]?.partial ?? {}).find((x) => WRITE_PARTIALS.includes(x))
  return p ?? 'read'
}
const levelAccess = (level, flowKey) => (level === 'can' ? 'full' : level === 'view' ? viewScope(flowKey) : 'none')

/**
 * The saved matrix (permissions rows `{ key, values: { role: level } }`) → the override table { [role]: { [flow]: access } }.
 * Diff-based (Q4): a cell equal to its roles.js default changes nothing (roles.js wins where the drawing and the code
 * disagree); a changed cell sets every flow of its row. The admin column is ignored (locked).
 */
export function overridesFrom(rows = []) {
  const out = {}
  const set = (role, flow, a) => {
    if (a === baseAccess(role, flow)) return
    ;(out[role] ??= {})[flow] = a
  }
  const byKey = Object.fromEntries((rows ?? []).map((r) => [r.key, r]))
  for (const role of EDITABLE_ROLES) {
    const cell = (k) => byKey[k]?.values?.[role] ?? defaultCell(role, k)
    const changed = (k) => PERMISSION_LEVELS.includes(cell(k)) && cell(k) !== defaultCell(role, k)
    for (const row of PERMISSION_ROWS) {
      if (row.leave || !changed(row.key)) continue
      for (const flow of row.flows) set(role, flow, levelAccess(cell(row.key), flow))
    }
    if (changed('request-leave') || changed('approve-leave')) {
      const a = cell('approve-leave') === 'can' ? 'full' : cell('request-leave') !== 'none' ? 'request-only' : 'none'
      set(role, 'leave-holidays', a)
    }
  }
  return out
}
let OVERRIDES = null
/** Install the saved matrix (server: getSession per request; client: the app layout). null → roles.js only. */
export function setAccessOverrides(table) {
  OVERRIDES = table && Object.keys(table).length ? table : null
}
export const accessOverrides = () => OVERRIDES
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
 * Wave 6 review M3: a module in `branch.closingModules` (switched off but with open items; set by the session) is not
 * hidden — it stays in «closing down» mode until its open items finish.
 */
export function hiddenModulesFor({ branch, role }) {
  const visible = role ? roleModules(role) : new Set(ALWAYS_ON)
  const closing = branch?.closingModules ?? []
  const off = new Set((branch?.modulesOff ?? []).filter((m) => SWITCHABLE.includes(m) && !closing.includes(m)))
  return ROLE_MODULES.filter((m) => off.has(m) || !visible.has(m))
}
