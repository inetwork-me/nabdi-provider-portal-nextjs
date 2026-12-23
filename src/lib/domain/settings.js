import { addDays } from '@/lib/dates'
import { addWorkingDays } from './availability'
import { riyadhIso } from './pause'
import { riyadhDate, settlementWeek, weekStart } from './settlement'
import { SWITCHABLE } from './roles'
import { PREF_CHANNELS, PREF_GROUPS, PREF_EVENTS, LOCKED, DEFAULT_PREFS } from './prefs'

/**
 * Settings rules (Wave 6, map §6–§7). Pure functions, unit-tested in tests/unit/settings.test.js.
 * Times are Riyadh ISO strings (+03:00); money halalas.
 */
const ms = (iso) => Date.parse(iso)
const HOUR = 3600000
const DAY = 24 * HOUR

// ── Branches (Q2, §6.2) ──────────────────────────────────────────────────────────────────────────────────────────
/**
 * The Branches table «الوحدات» label from `modulesOff` (Q2): [] → 'all' «كل الوحدات»; home-care only → 'noHomeCare'
 * «بدون الرعاية المنزلية»; both switchables (home-care + services) → 'clinicsOnly' «العيادات فقط»; services only →
 * 'noServices' (builder copy).
 */
export function branchModulesLabel(modulesOff = []) {
  const off = new Set((modulesOff ?? []).filter((m) => SWITCHABLE.includes(m)))
  if (off.has('home-care') && off.has('services')) return 'clinicsOnly'
  if (off.has('home-care')) return 'noHomeCare'
  if (off.has('services')) return 'noServices'
  return 'all'
}
/** Sheet checkboxes ↔ modulesOff: { homeCare, services } (true = on). Bookings & cases is core (always on). */
export const modulesOf = (modulesOff = []) => ({ bookings: true, homeCare: !modulesOff.includes('home-care'), services: !modulesOff.includes('services') })
export const modulesOffFrom = ({ homeCare = true, services = true } = {}) => [...(homeCare ? [] : ['home-care']), ...(services ? [] : ['services'])]
/**
 * Home care items that keep a switched-off branch in «closing down» mode (Wave 6 review M3): visits not finished yet
 * and care plans not done (active or paused). Also the Branch sheet alert count (branchesPage.openVisits).
 */
export const HC_OPEN_VISITS = ['awaiting-assignment', 'assigned', 'awaiting-patient', 'on-the-way', 'in-session']
export const HC_OPEN_PLANS = ['active', 'paused']
export const openHomeCareItems = (branchId, visits = [], plans = []) =>
  visits.filter((v) => v.branchId === branchId && HC_OPEN_VISITS.includes(v.status)).length + plans.filter((p) => p.branchId === branchId && HC_OPEN_PLANS.includes(p.status)).length
/** The count shown as «فيه 4 زيارات مفتوحة» (closing alert, branch sheet): open visits only; plans still keep the mode on. */
export const openHomeCareVisits = (branchId, visits = []) => visits.filter((v) => v.branchId === branchId && HC_OPEN_VISITS.includes(v.status)).length
/**
 * Modules a branch keeps in «closing down» mode (M3): switched off (modulesOff) but with open items → ['home-care'] or [].
 * In this mode the module stays in the nav and its pages load, finishing actions work, and every create is refused.
 */
export const closingModulesOf = (branch, visits, plans) =>
  (branch?.modulesOff ?? []).includes('home-care') && openHomeCareItems(branch.id, visits, plans) > 0 ? ['home-care'] : []

/**
 * Branch status badge: a branch still waiting for Nabdi's licence check → 'pending-licence' (warning «بانتظار تحقق نبضي»);
 * paused bookings → 'paused' + `until` (date of resumeAt, «متوقف مؤقتًا · يرجع 10 رجب»); else 'accepting'.
 */
export function branchStatus(branch, bookingsStatus = branch?.bookingsStatus) {
  if (branch?.status === 'pending-licence') return { kind: 'pending-licence', until: null }
  if (bookingsStatus?.status === 'paused') return { kind: 'paused', until: bookingsStatus.resumeAt ? riyadhDate(bookingsStatus.resumeAt) : (branch?.pausedUntil ?? null), mode: bookingsStatus.until ?? null }
  return { kind: 'accepting', until: null }
}

export const CITIES = ['riyadh', 'jeddah', 'makkah', 'madinah', 'dammam', 'khobar', 'taif', 'abha', 'tabuk', 'buraydah']
export const CITY_NAMES = {
  riyadh: { ar: 'الرياض', en: 'Riyadh' }, jeddah: { ar: 'جدة', en: 'Jeddah' }, makkah: { ar: 'مكة', en: 'Makkah' },
  madinah: { ar: 'المدينة المنورة', en: 'Madinah' }, dammam: { ar: 'الدمام', en: 'Dammam' }, khobar: { ar: 'الخبر', en: 'Al Khobar' },
  taif: { ar: 'الطائف', en: 'Taif' }, abha: { ar: 'أبها', en: 'Abha' }, tabuk: { ar: 'تبوك', en: 'Tabuk' }, buraydah: { ar: 'بريدة', en: 'Buraydah' },
}
/** Landline «011 456 2200» (01[1-7] area code + 7 digits; spaces optional; a 05 mobile is refused). */
export const LANDLINE_RE = /^01[1-7] ?\d{3} ?\d{4}$/
/** Branch licence «1448-RYD-20417». */
export const LICENCE_RE = /^\d{4}-[A-Z]{3}-\d{5}$/
/** «0114562200» → «011 456 2200». */
export const formatLandline = (v) => String(v ?? '').replace(/\s/g, '').replace(/^(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3')

// ── Facility (§7.9, Q47) ─────────────────────────────────────────────────────────────────────────────────────────
export const FACILITY_TYPES = ['general-hospital', 'specialist-hospital', 'medical-complex', 'clinic', 'home-care-centre']
export const CR_RE = /^\d{10}$/
export const VAT_RE = /^3\d{13}3$/
export const UNIFIED_RE = /^92\d{7}$/
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export const WEBSITE_RE = /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/\S*)?$/i
export const ABOUT_MAX = 600
export const PROFILE_URL = 'https://nabdi.sa/p/taiba'
export const SUPPORT_PHONE = '920000123'

// ── Clinics (Q12, Q14) ───────────────────────────────────────────────────────────────────────────────────────────
/**
 * The clinic «الأطباء» caption data (Q14, computed from users.clinicId): { first (the first doctor's name), others
 * (count after the first), secondSex ('m'|'f'|null, for «وطبيبة»), count }. No doctors → { count: 0 }.
 */
export function doctorLine(doctors = []) {
  if (!doctors.length) return { count: 0, first: null, others: 0, secondSex: null }
  return { count: doctors.length, first: doctors[0].name, others: doctors.length - 1, secondSex: doctors[1]?.sex ?? null }
}
/** «تطلع في نبضي» can be on only with a Nabdi specialty and ≥ 1 live service (§7.8); else the disabled reason. */
export function nabdiSwitch({ specialtyCode, liveServices }) {
  if (!specialtyCode) return { allowed: false, reason: 'notOnNabdi' }
  if (!liveServices) return { allowed: false, reason: 'noLiveService' }
  return { allowed: true, reason: null }
}
export const CLINICS_FIRST = 8

// ── Users (§6.4, §7.3, Q7, Q9, Q33, Q44) ────────────────────────────────────────────────────────────────────────
export const USERS_PER_PAGE = 8
export const INVITE_DAYS = 7
/** Saudi mobile as stored on users: «0551232290». */
export const USER_MOBILE_RE = /^05\d{8}$/
export const normalizeUserMobile = (v) => {
  let s = String(v ?? '').replace(/[\s()-]/g, '').replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
  if (s.startsWith('+966')) s = `0${s.slice(4)}`
  else if (s.startsWith('00966')) s = `0${s.slice(5)}`
  else if (s.startsWith('966')) s = `0${s.slice(3)}`
  else if (/^5\d{8}$/.test(s)) s = `0${s}`
  return s
}
/** «05•• ••• 2290» — the only form a user's mobile ever leaves the server in (Q44). */
export const maskUserMobile = (mobile) => (mobile ? `05•• ••• ${String(mobile).slice(-4)}` : null)
export const mobileLast4 = (mobile) => (mobile ? String(mobile).slice(-4) : null)

/** The drawn table order (8 drawn rows), then role order, then the English name. */
const DRAWN = ['u-sarah', 'u-noura', 'u-khalid', 'u-faisal-h', 'u-mona', 'u-abdulaziz', 'u-hind', 'u-bandar']
const ROLE_ORDER = ['admin', 'receptionist', 'doctor', 'coordinator', 'field', 'accountant']
export function sortUsers(users) {
  const rank = (u) => (DRAWN.includes(u.id) ? DRAWN.indexOf(u.id) : 100 + ROLE_ORDER.indexOf(u.role) * 1)
  return [...users].sort((a, b) => rank(a) - rank(b) || String(a.name?.en ?? '').localeCompare(String(b.name?.en ?? '')))
}
/** Invite expiry: invitedAt + 7 days (Q33). */
export const inviteExpiry = (at) => riyadhIso(ms(at) + INVITE_DAYS * DAY)
/** Whole days left, rounded up (4.93 → 5); 0 once expired. */
export const inviteDaysLeft = (user, now) => (user?.inviteExpiresAt ? Math.max(0, Math.ceil((ms(user.inviteExpiresAt) - ms(now)) / DAY)) : null)
/** 'active' | 'paused' | 'invited' | 'expired' (an invited user past inviteExpiresAt, «الدعوة انتهت»). */
export function userStatus(user, now) {
  if (user?.status === 'invited') return user.inviteExpiresAt && ms(now) >= ms(user.inviteExpiresAt) ? 'expired' : 'invited'
  return user?.status ?? 'active'
}
/** Full-org admins (branchIds 'all') that are not paused / invited. */
export const orgAdmins = (users) => users.filter((u) => u.role === 'admin' && u.branchIds === 'all' && (u.status ?? 'active') === 'active')
/** Pausing / demoting `target` would leave no active all-branch admin. */
export const isLastAdmin = (target, users) => target?.role === 'admin' && target.branchIds === 'all' && orgAdmins(users).every((u) => u.id === target.id)
/** Branches a user may hand out (Q28): an all-branch admin → every branch; a branch admin → theirs. */
export const assignableBranches = (user, branches) => (user?.branchIds === 'all' ? branches.map((b) => b.id) : (user?.branchIds ?? []))
/** `ids` ('all' or a list) ⊆ the user's branches. */
export const withinBranches = (user, ids) => user?.branchIds === 'all' || (ids !== 'all' && Array.isArray(ids) && ids.every((id) => user?.branchIds?.includes(id)))
/** Q28: org-wide sections need an admin on every branch. */
export const isOrgAdmin = (user, role) => role === 'admin' && user?.branchIds === 'all'
/** A user who may act (sign in): not paused, not still invited (§7.3; Wave 6 review m1). */
export const isActiveUser = (user) => Boolean(user) && (user.status ?? 'active') === 'active'
/**
 * Wave 6 review B1 / m5: why `actor` (role `actorRole`) may not manage `target` (edit role / branches, pause, resume,
 * resend) → an error key, or null when allowed. Checked in this order:
 *   'owner'         (409) the org owner (org.ownerUserId, the bank OTP recipient) can't be paused, demoted or re-scoped
 *                         by anyone (`change` false = a harmless action such as resume, allowed);
 *   'adminRoleOnly' (403) a non-admin (even with «المستخدمون والصلاحيات» = can) never manages an admin;
 *   'orgAdminOnly'  (403) only an all-branch admin manages another all-branch admin;
 *   'forbidden'     (403) the target's branches must all be the actor's (Q28).
 */
export function manageError({ actor, actorRole, target, ownerId, change = true }) {
  if (!target) return 'notFound'
  if (change && ownerId && target.id === ownerId) return 'owner'
  if (target.role === 'admin' && actorRole !== 'admin') return 'adminRoleOnly'
  if (isOrgAdmin(target, target.role) && !isOrgAdmin(actor, actorRole)) return 'orgAdminOnly'
  if (!withinBranches(actor, target.branchIds)) return 'forbidden'
  return null
}
export const MANAGE_STATUS = { owner: 409, adminRoleOnly: 403, orgAdminOnly: 403, forbidden: 403, notFound: 404 }
/** B1: the admin role is given (or removed) by an admin only; 'all' branches by an all-branch admin only. */
export const rolesAssignable = (actorRole, roles) => (actorRole === 'admin' ? roles : roles.filter((r) => r !== 'admin'))

// ── Bank change (§7.2, Q29–Q31) ──────────────────────────────────────────────────────────────────────────────────
export const OTP_TTL_MIN = 10
export const OTP_MAX_TRIES = 5
export const OTP_RESEND_SEC = 60
/** Wave 6 review M1: 5 wrong tries (or 5 codes in one round) lock the change for 15 min. */
export const OTP_LOCK_MIN = 15
export const OTP_MAX_SENDS = 5
export const LETTER_TYPES = ['application/pdf', 'image/jpeg', 'image/png']
export const LETTER_MAX_BYTES = 5 * 1024 * 1024
/**
 * The OTP's state from the REAL time elapsed since it was sent (OTP windows are real-time UX; the fixed demo clock
 * never moves): 'none' | 'expired' (≥ 10 min) | 'locked' (5 wrong tries) | 'live'. resendIn = seconds until a resend.
 * `nowMs` (real time) reads the 15-min lock (`otp.lockedUntilMs`): while it runs → 'locked' + `lockedFor` (minutes left).
 */
export function otpState(otp, elapsedMs, nowMs = null) {
  const lockLeft = otp?.lockedUntilMs && nowMs != null ? otp.lockedUntilMs - nowMs : 0
  if (lockLeft > 0) return { state: 'locked', resendIn: Math.ceil(lockLeft / 1000), triesLeft: 0, lockedFor: Math.ceil(lockLeft / 60000) }
  if (!otp?.code) return { state: 'none', resendIn: 0, triesLeft: OTP_MAX_TRIES }
  const resendIn = Math.max(0, Math.ceil((OTP_RESEND_SEC * 1000 - elapsedMs) / 1000))
  const triesLeft = Math.max(0, OTP_MAX_TRIES - (otp.tries ?? 0))
  if (elapsedMs >= OTP_TTL_MIN * 60000) return { state: 'expired', resendIn, triesLeft }
  if (triesLeft === 0) return { state: 'locked', resendIn, triesLeft }
  return { state: 'live', resendIn, triesLeft }
}
/** Nabdi checks within 1 working day (Sun–Thu): Sun 4 Rajab 10:40 → Mon 5 Rajab 10:40. */
export function bankCheckDue(now) {
  const day = riyadhDate(now)
  return `${addWorkingDays(day, 1)}${now.slice(10)}`
}
/**
 * Q29: the payout account is fixed per week when the week OPENS. A change verified at `at` applies from the first week
 * that opens after it (the next Sunday): verified Mon 14 Dec → week 2026-12-20.
 */
export const appliesFromWeek = (at) => addDays(weekStart(at), 7)
/** The bank a week's settlement is paid to: before org.bank.fromWeek → the previous account (Q29). */
export function payoutBankFor(org, week) {
  const cur = org?.bank ?? null
  if (cur?.fromWeek && week < cur.fromWeek && org?.bankPrevious) return org.bankPrevious
  return cur
}
/**
 * Wave 6 review m4: the `bankPrevious` to keep when a new change is verified at `at`. While the current account hasn't
 * started yet (its fromWeek is still ahead), the weeks before it stay on the account they opened with (the old
 * bankPrevious); a second change in the same week replaces only the account that hadn't started.
 */
export function previousOnVerify(org, at) {
  const cur = org?.bank ?? null
  if (cur?.fromWeek && org?.bankPrevious && weekStart(at) < cur.fromWeek) return org.bankPrevious
  return cur
}
/**
 * The bank-change note for `week`'s settlement (Finance bank card, Settings › Bank next row; Wave 6 connect):
 *   pending change          → { kind: 'pending', last4 (the new account), dueAt }
 *   verified, starts later  → { kind: 'starts', last4 (new), previousLast4 (the account this week still pays to),
 *                               fromWeek, fromPayday (the first payday on the new account) }
 *   else null.
 */
export function payoutNote(org, week) {
  const ch = org?.bankChange
  if (ch?.status === 'pending') return { kind: 'pending', last4: ch.last4 ?? null, dueAt: ch.dueAt ?? null }
  const cur = org?.bank
  if (cur?.fromWeek && week < cur.fromWeek && org?.bankPrevious) {
    return { kind: 'starts', last4: cur.last4 ?? null, previousLast4: org.bankPrevious.last4 ?? null, fromWeek: cur.fromWeek, fromPayday: settlementWeek(cur.fromWeek).payday }
  }
  return null
}

// ── Notification preferences (§6.6, §7.5, Q24, Q43) ─────────────────────────────────────────────────────────────
export { PREF_CHANNELS, PREF_GROUPS, PREF_EVENTS, LOCKED, DEFAULT_PREFS }
export const isLocked = (event, channel) => Boolean(LOCKED[event]?.includes(channel))
/** Events that still send SMS / WhatsApp during quiet hours (Q43). */
export const QUIET_EXEMPT = ['newNabdiBooking', 'newDevice']
export const DEFAULT_QUIET = { on: true, from: '23:00', to: '07:00' }
/** Quiet-hours options: 30-min steps 00:00 … 23:30 (Q25). */
export const QUIET_TIMES = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`)

/**
 * A user's effective matrix (Q24): the facility defaults (org.notificationDefaults, else the drawn matrix) overlaid with
 * the user's own `notificationPrefs`; locked cells are always on. → { events: { [event]: { [channel]: bool } }, quiet }.
 */
export function prefsFor(user, org) {
  const base = org?.notificationDefaults ?? {}
  const own = user?.notificationPrefs ?? {}
  const events = {}
  for (const e of PREF_EVENTS) {
    events[e] = {}
    for (const c of PREF_CHANNELS) {
      const v = own.events?.[e]?.[c] ?? base.events?.[e]?.[c] ?? DEFAULT_PREFS[e][c]
      events[e][c] = isLocked(e, c) ? true : Boolean(v)
    }
  }
  const quiet = { ...DEFAULT_QUIET, ...(base.quiet ?? {}), ...(own.quiet ?? {}) }
  return { events, quiet }
}
/** The facility matrix alone (Q24 «للمنشأة كلها»). */
export const facilityPrefs = (org) => prefsFor(null, org)

const toMin = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5))
/** Is the Riyadh clock time `hhmm` inside the quiet window (from inclusive, to exclusive; crossing midnight allowed)? */
export function inQuiet(quiet, hhmm) {
  if (!quiet?.on || quiet.from === quiet.to) return false
  const t = toMin(hhmm)
  const a = toMin(quiet.from)
  const b = toMin(quiet.to)
  return a < b ? t >= a && t < b : t >= a || t < b
}
/** Quiet window check (Q25): both on the 30-min list and different (422 sameTime / timeInvalid). */
export function quietError({ from, to }) {
  if (!QUIET_TIMES.includes(from) || !QUIET_TIMES.includes(to)) return 'timeInvalid'
  if (from === to) return 'sameTime'
  return null
}
/**
 * The channels a notification goes out on for one recipient (§7.5, the only place prefs are read for delivery):
 * the event's switches that are on; during quiet hours SMS and WhatsApp drop out unless the event is exempt (Q43).
 * Portal and email always go. `event` null (kinds with no preference row) → portal only.
 */
export function deliveryFor(prefs, event, at) {
  if (!event || !prefs?.events?.[event]) return ['portal']
  const hhmm = riyadhIso(ms(at)).slice(11, 16)
  const quiet = inQuiet(prefs.quiet, hhmm) && !QUIET_EXEMPT.includes(event)
  return PREF_CHANNELS.filter((c) => prefs.events[event][c] && !(quiet && (c === 'sms' || c === 'whatsapp')))
}

// ── Booking channels (Q27) + payment methods (Q45) ───────────────────────────────────────────────────────────────
export const BOOKING_CHANNELS = ['nabdi', 'online', 'walkin']
/** The card switch shows on when any branch has the channel on (Q27). */
export const channelOnAnywhere = (branches, channel) => branches.some((b) => !(b.channelsOff ?? []).includes(channel))
/** A branch must keep ≥ 1 channel on (Wave 3 rule, 422 lastChannel). */
export const keepsAChannel = (channelsOff) => BOOKING_CHANNELS.some((c) => !channelsOff.includes(c))
export const PAYMENT_METHODS = ['mada', 'cards', 'applePay', 'tamara', 'payAtClinic', 'bankTransfer']
export const ONLINE_METHODS = ['mada', 'cards', 'applePay', 'tamara']
export const methodOn = (methods, key) => (key === 'bankTransfer' ? Boolean(methods?.bankTransfer?.on) : Boolean(methods?.[key]))
