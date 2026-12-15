import 'server-only'
import { randomInt } from 'node:crypto'
import { readCollection, updateCollection } from './store'
import { check, patchRow, insertRow } from './booking-actions'
import { outbox } from './schedule-actions'
import { addNotification } from './notifications'
import { settingsRights, userRow } from './settings'
import { ROLES, PERMISSION_ROWS, PERMISSION_LEVELS, EDITABLE_ROLES, defaultCell, overridesFrom, setAccessOverrides } from '@/lib/domain/roles'
import { isSpecialtyCode, specialtyOf } from '@/lib/domain/specialties'
import { isBookable } from '@/lib/domain/services'
import { validateIban, maskIban, last4Of, normalizeIban } from '@/lib/domain/iban'
import {
  ABOUT_MAX, BOOKING_CHANNELS, CITIES, CITY_NAMES, CR_RE, EMAIL_RE, FACILITY_TYPES, LANDLINE_RE, LETTER_MAX_BYTES, LETTER_TYPES, LICENCE_RE,
  ONLINE_METHODS, OTP_MAX_TRIES, PAYMENT_METHODS, PREF_CHANNELS, PREF_EVENTS, UNIFIED_RE, VAT_RE, WEBSITE_RE, appliesFromWeek, bankCheckDue,
  formatLandline, inviteExpiry, isLastAdmin, isLocked, isOrgAdmin, keepsAChannel, MANAGE_STATUS, manageError, modulesOffFrom, nabdiSwitch,
  normalizeUserMobile, OTP_LOCK_MIN, OTP_MAX_SENDS, otpState, previousOnVerify, quietError, USER_MOBILE_RE, userStatus, withinBranches,
} from '@/lib/domain/settings'
import { IMAGE_MAX_BYTES, IMAGE_TYPES } from '@/lib/domain/help'
import { isDemo } from '@/lib/demo'

/**
 * Settings action plumbing (Wave 6 map §7, Q2–Q4, Q9, Q26–Q35, Q44–Q47). Route files under
 * src/app/api/actions/settings/<name>/route.js call these inside actionRoute (so: under the store lock).
 * Every error key is `settings.errors.<key>` (else common.errors); the status codes are in booking-actions STATUS.
 */

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v)
const str = (v, max = 200) => typeof v === 'string' && v.trim().length > 0 && v.length <= max
/** A bilingual field: a string (copied to both) or { ar, en }. `need` = which language must be filled. */
function biText(v, { max = 200, need = ['ar', 'en'], code = 'nameRequired' } = {}) {
  const o = typeof v === 'string' ? { ar: v, en: v } : isObj(v) ? v : {}
  const ar = typeof o.ar === 'string' ? o.ar.trim() : ''
  const en = typeof o.en === 'string' ? o.en.trim() : ''
  if (need.includes('ar')) check(ar.length > 0, code, 422)
  if (need.includes('en')) check(en.length > 0, code === 'nameRequired' ? 'nameEnRequired' : code, 422)
  check(ar.length <= max && en.length <= max, 'tooLong', 422)
  return { ar: ar || en, en: en || ar }
}
/** Q28: org-wide writes (facility info, a new branch, permissions, bank, facility notification defaults, all-branch channels). */
export const requireOrgAdmin = (s) => check(isOrgAdmin(s.user, s.role), 'orgOnly', 403)
/** A branch-scoped write: org admins any branch, others their own (403 forbidden). */
const requireBranch = (s, branchId) => check(isOrgAdmin(s.user, s.role) || s.branches.some((b) => b.id === branchId), 'forbidden', 403)
/** Mock upload (Q32): only { name, size, type } is kept, never the bytes. */
function fileMeta(f, { types, max, required = true, missing = 'letterRequired', typeCode = 'fileType', sizeCode = 'fileTooBig' }) {
  if (f == null) {
    check(!required, missing, 422)
    return null
  }
  check(isObj(f) && str(f.name, 200) && Number.isFinite(f.size) && f.size > 0, 'invalidBody')
  check(types.includes(f.type), typeCode, 422)
  check(f.size <= max, sizeCode, 422)
  return { name: f.name, size: f.size, type: f.type }
}

// ── Facility info (§7.9, Q34, Q47) ─────────────────────────────────────────────────────────────────────────────
export const FACILITY_TYPE_NAMES = {
  'general-hospital': { ar: 'مستشفى عام', en: 'General hospital' },
  'specialist-hospital': { ar: 'مستشفى تخصصي', en: 'Specialist hospital' },
  'medical-complex': { ar: 'مجمع طبي', en: 'Medical complex' },
  clinic: { ar: 'عيادة', en: 'Clinic' },
  'home-care-centre': { ar: 'مركز رعاية منزلية', en: 'Home care centre' },
}
/**
 * facility-save: partial — only the fields sent change. name {ar,en} required both · typeKey (FACILITY_TYPES) ·
 * cr 10 digits · vat 15 digits 3…3 · unifiedNumber 92 + 7 · email · website · address {ar,en} · about ≤ 600 per
 * language. The MOH licence is not editable here. Writes org.lastEdit. → the changed org fields.
 */
export async function saveFacility({ body, s, now, user }) {
  requireOrgAdmin(s)
  const f = {}
  if ('name' in body) f.name = biText(body.name)
  if ('typeKey' in body) {
    check(FACILITY_TYPES.includes(body.typeKey), 'invalidBody')
    f.typeKey = body.typeKey
    f.type = FACILITY_TYPE_NAMES[body.typeKey]
  }
  const digits = (v) => String(v ?? '').replace(/\s/g, '')
  if ('cr' in body) check(CR_RE.test((f.cr = digits(body.cr))), 'crInvalid', 422)
  if ('vat' in body) check(VAT_RE.test((f.vat = digits(body.vat))), 'vatInvalid', 422)
  if ('unifiedNumber' in body) check(UNIFIED_RE.test((f.unifiedNumber = digits(body.unifiedNumber))), 'unifiedInvalid', 422)
  if ('email' in body) check(typeof body.email === 'string' && EMAIL_RE.test((f.email = body.email.trim())), 'emailInvalid', 422)
  if ('website' in body) check(typeof body.website === 'string' && WEBSITE_RE.test((f.website = body.website.trim())), 'websiteInvalid', 422)
  if ('address' in body) f.address = biText(body.address, { max: 300, code: 'invalidBody' })
  if ('about' in body) {
    const o = isObj(body.about) ? body.about : { ar: body.about, en: body.about }
    check(['ar', 'en'].every((k) => o[k] == null || typeof o[k] === 'string'), 'invalidBody')
    check(['ar', 'en'].every((k) => (o[k] ?? '').length <= ABOUT_MAX), 'aboutTooLong', 422, { max: ABOUT_MAX })
    f.about = { ar: (o.ar ?? '').trim(), en: (o.en ?? '').trim() }
  }
  check(Object.keys(f).length > 0, 'noChange', 422)
  const lastEdit = { at: now, by: user.id }
  await updateCollection('org', (org) => ({ ...org, ...f, lastEdit }))
  return { org: f, lastEdit: { at: now, by: { id: user.id, name: user.name } } }
}
/** logo: { file: {name,size,type} | null (remove) }. photo: { file } adds one, { remove: index } drops one (max 8). */
// v1.1 #2 Logo Tile copy «صورة مربعة PNG أو SVG · حتى 2 ميجا». Only file metadata is stored here; a real upload
// backend must sanitise SVG before serving it.
export const LOGO_TYPES = ['image/png', 'image/svg+xml']
export const LOGO_MAX_BYTES = 2 * 1024 * 1024
export async function saveLogo({ body, s, now, user }) {
  requireOrgAdmin(s)
  const logo = body.file === null ? null : fileMeta(body.file, { types: LOGO_TYPES, max: LOGO_MAX_BYTES })
  await updateCollection('org', (org) => ({ ...org, logo, lastEdit: { at: now, by: user.id } }))
  return { logo }
}
export const PHOTOS_MAX = 8
export async function savePhoto({ body, s, now, user }) {
  requireOrgAdmin(s)
  const org = await readCollection('org')
  const photos = [...(org.photos ?? [])]
  const index = (i) => Number.isInteger(i) && i >= 0 && i < photos.length
  if (body.remove != null) {
    check(index(body.remove), 'invalidBody')
    photos.splice(body.remove, 1)
  } else if (body.main != null) {
    // v1.1 #2 «خلّها الصورة الرئيسية»: photo i moves to index 0 (the Nabdi profile shows photos[0] first).
    check(index(body.main), 'invalidBody')
    photos.unshift(...photos.splice(body.main, 1))
  } else {
    check(photos.length < PHOTOS_MAX, 'invalidBody')
    photos.push({ ...fileMeta(body.file, { types: IMAGE_TYPES, max: IMAGE_MAX_BYTES }), addedAt: now })
  }
  await updateCollection('org', (o) => ({ ...o, photos, lastEdit: { at: now, by: user.id } }))
  return { photos }
}

// ── Branches (§7.1, §7.8, Q2, Q3) ──────────────────────────────────────────────────────────────────────────────
const sameName = (a, b) => ['ar', 'en'].some((k) => a?.[k] && b?.[k] && a[k].trim().toLowerCase() === b[k].trim().toLowerCase())
/**
 * branch-save { id?, name {ar,en}, cityKey, district {ar,en}|string, phone, licence, modules: { homeCare, services } }.
 * New (no id): org admin only (403 orgOnly) → status 'pending-licence' (dev branch-verify makes it active).
 * Edit: org admin or an admin of that branch. Duplicate name → 409 duplicate. modules → branches[].modulesOff (Q3: only
 * NEW items stop; open visits / plans / money of the branch carry on). Bookings is core (never in modulesOff).
 * `modules` left out (or a key of it left out) keeps the stored value (Wave 6 review m3); a new branch defaults to on.
 */
export async function saveBranch({ body, s, now, user }) {
  const isNew = body.id == null
  if (isNew) requireOrgAdmin(s)
  else {
    check(typeof body.id === 'string' && body.id.length < 40, 'invalidBody')
    requireBranch(s, body.id)
  }
  const branches = await readCollection('branches')
  const old = isNew ? null : branches.find((b) => b.id === body.id)
  check(isNew || old, 'notFound')
  const name = biText(body.name)
  check(!branches.some((b) => b.id !== old?.id && sameName(b.name, name)), 'duplicate', 409)
  check(CITIES.includes(body.cityKey), 'cityRequired', 422)
  const district = body.district == null || body.district === '' ? null : biText(body.district, { code: 'invalidBody', need: [] })
  const phone = String(body.phone ?? '').trim()
  check(LANDLINE_RE.test(phone), 'phoneInvalid', 422)
  const licence = String(body.licence ?? '').trim().toUpperCase()
  check(LICENCE_RE.test(licence), 'licenceInvalid', 422)
  const m = body.modules ?? {}
  check(isObj(m) && typeof (m.homeCare ?? true) === 'boolean' && typeof (m.services ?? true) === 'boolean', 'invalidBody')
  const wasOff = old?.modulesOff ?? []
  const modulesOff = modulesOffFrom({ homeCare: m.homeCare ?? !wasOff.includes('home-care'), services: m.services ?? !wasOff.includes('services') })
  const city = CITY_NAMES[body.cityKey]
  const address = { ar: [city.ar, district?.ar].filter(Boolean).join('، '), en: [city.en, district?.en].filter(Boolean).join(', ') }
  const fields = { name, short: name, cityKey: body.cityKey, city, district, phone: formatLandline(phone), licence, modulesOff, updatedAt: now, updatedBy: user.id }
  if (isNew) {
    const n = branches.filter((b) => /^br-\d+$/.test(b.id)).length + 1
    const branch = await insertRow('branches', {
      id: `br-${n}`, main: false, ...fields, address, status: 'pending-licence', createdAt: now, createdBy: user.id, channelsOff: [], bookingsStatus: { status: 'accepting' },
    })
    return { branch, created: true }
  }
  // Q3 / an edit keeps the drawn address unless the city / district changed.
  const moved = old.cityKey !== body.cityKey || JSON.stringify(old.district ?? null) !== JSON.stringify(district)
  const branch = await patchRow('branches', old.id, (b) => ({ ...b, ...fields, ...(moved ? { address } : {}) }))
  return { branch, created: false }
}
/** Dev only: branch-verify { id } — Nabdi checked the licence: pending-licence → active. */
export async function verifyBranch({ body, s, now }) {
  requireOrgAdmin(s)
  const branches = await readCollection('branches')
  const b = branches.find((x) => x.id === body.id)
  check(b, 'notFound')
  check(b.status === 'pending-licence', 'wrongStatus')
  return { branch: await patchRow('branches', b.id, (x) => ({ ...x, status: 'active', verifiedAt: now })) }
}

// ── Clinics (§7.8, Q12, Q14) ───────────────────────────────────────────────────────────────────────────────────
/**
 * clinic-save { id?, branchId (new), specialtyCode (one of the 33, 422 specialtyRequired), name {ar,en}|string
 * (default «عيادة {specialty}»), doctorIds? [] (doctors of the branch; their users.clinicId moves here), onNabdi?,
 * location? }. → { clinic }
 */
export async function saveClinic({ body, s, now, user }) {
  const isNew = body.id == null
  const clinics = await readCollection('clinics')
  const old = isNew ? null : clinics.find((c) => c.id === body.id)
  check(isNew || old, 'notFound')
  const branchId = old?.branchId ?? body.branchId
  check(typeof branchId === 'string', 'branchRequired', 422)
  requireBranch(s, branchId)
  const branches = await readCollection('branches')
  check(branches.some((b) => b.id === branchId), 'notFound')
  check(isSpecialtyCode(body.specialtyCode), 'specialtyRequired', 422)
  const spec = specialtyOf(body.specialtyCode)
  const name = body.name == null || body.name === '' ? { ar: `عيادة ${spec.name.ar}`, en: `${spec.name.en} Clinic` } : biText(body.name)
  check(!clinics.some((c) => c.id !== old?.id && c.branchId === branchId && sameName(c.name, name)), 'duplicate', 409)
  const users = await readCollection('users')
  let doctorIds = null
  if (body.doctorIds != null) {
    check(Array.isArray(body.doctorIds) && body.doctorIds.length <= 30 && body.doctorIds.every((id) => typeof id === 'string'), 'invalidBody')
    doctorIds = [...new Set(body.doctorIds)]
    check(doctorIds.every((id) => users.some((u) => u.id === id && u.role === 'doctor' && (u.branchIds === 'all' || u.branchIds?.includes(branchId)))), 'invalidBody')
  }
  const location = body.location == null || body.location === '' ? (old?.location ?? null) : biText(body.location, { code: 'invalidBody', need: [] })
  const fields = { name, specialtyCode: body.specialtyCode, specialty: spec.name, location, updatedAt: now, updatedBy: user.id }
  let id = old?.id
  let clinic
  if (isNew) {
    // Wave 6 review M2: the whole branch id + the first free number, so two branches never share a clinic id.
    const taken = new Set(clinics.map((c) => c.id))
    const stem = `cl-${branchId}-${body.specialtyCode.toLowerCase()}`
    let n = clinics.filter((c) => c.branchId === branchId).length + 1
    while (taken.has(`${stem}-${n}`)) n++
    id = `${stem}-${n}`
    check(!taken.has(id), 'duplicate', 409)
    clinic = await insertRow('clinics', { id, branchId, ...fields, doctors: 0, onNabdi: body.onNabdi !== false, createdAt: now, createdBy: user.id })
  } else clinic = await patchRow('clinics', id, (c) => ({ ...c, ...fields }))
  if (doctorIds) {
    const touched = new Set([id])
    await updateCollection('users', (rows) =>
      rows.map((u) => {
        if (doctorIds.includes(u.id) && u.clinicId !== id) {
          if (u.clinicId) touched.add(u.clinicId)
          return { ...u, clinicId: id }
        }
        if (!doctorIds.includes(u.id) && u.clinicId === id) return { ...u, clinicId: null }
        return u
      }),
    )
    // Q14: the stored count follows the users of the clinics touched (the calendar still reads clinics[].doctors).
    const after = await readCollection('users')
    await updateCollection('clinics', (rows) => rows.map((c) => (touched.has(c.id) ? { ...c, doctors: after.filter((u) => u.role === 'doctor' && u.clinicId === c.id).length } : c)))
    clinic = (await readCollection('clinics')).find((c) => c.id === id)
  }
  return { clinic, created: isNew }
}
/** clinic-visibility { id, on } — «تطلع في نبضي»: on needs a Nabdi specialty + ≥ 1 live service (422 notOnNabdi / noLiveService). */
export async function clinicVisibility({ body, s, now, user }) {
  check(typeof body.on === 'boolean', 'invalidBody')
  const clinics = await readCollection('clinics')
  const c = clinics.find((x) => x.id === body.id)
  check(c, 'notFound')
  requireBranch(s, c.branchId)
  if (body.on) {
    const services = await readCollection('services')
    const sw = nabdiSwitch({ specialtyCode: c.specialtyCode, liveServices: services.filter((x) => x.clinicId === c.id && isBookable(x)).length })
    check(sw.allowed, sw.reason, 422)
  }
  return { clinic: await patchRow('clinics', c.id, (x) => ({ ...x, onNabdi: body.on, updatedAt: now, updatedBy: user.id })) }
}

// ── Users (§7.3, Q9, Q28, Q33, Q44) ────────────────────────────────────────────────────────────────────────────
const initialsOf = (name) =>
  Object.fromEntries(['ar', 'en'].map((k) => [k, (name[k] ?? '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => (k === 'ar' ? w.replace(/^ال/, '') : w)[0] ?? '').join('').toUpperCase()]))
/**
 * The branch ids a user may hand out (Q28): org admin → 'all' or any; a branch admin → a subset of theirs (403 branchNotYours).
 * Wave 6 review B1: «كل الفروع» ('all') only from an all-branch admin — a non-admin on every branch gets 403 orgAdminOnly.
 */
function branchIdsFrom(s, v, branches) {
  if (v === 'all') {
    check(s.user?.branchIds === 'all', 'branchNotYours', 403)
    check(isOrgAdmin(s.user, s.role), 'orgAdminOnly', 403)
    return 'all'
  }
  check(Array.isArray(v) && v.length > 0, 'branchRequired', 422)
  const ids = [...new Set(v)]
  check(ids.every((id) => branches.some((b) => b.id === id)), 'invalidBody')
  check(withinBranches(s.user, ids), 'branchNotYours', 403)
  return ids
}
const findUser = async (id) => {
  check(typeof id === 'string' && id.length < 40, 'invalidBody')
  const users = await readCollection('users')
  const u = users.find((x) => x.id === id)
  check(u, 'notFound')
  return { u, users }
}
/**
 * May the caller manage `u` (Q28 + Wave 6 review B1 / m5)? `manageError`: 409 owner (the org owner, for any change),
 * 403 adminRoleOnly (a non-admin and an admin target), 403 orgAdminOnly (an all-branch admin target, caller not one),
 * 403 forbidden (the target's branches aren't all the caller's). `change` false = resume / resend (owner allowed).
 */
async function requireManage(s, u, { change = true } = {}) {
  const org = await readCollection('org')
  const err = manageError({ actor: s.user, actorRole: s.role, target: u, ownerId: org.ownerUserId, change })
  check(!err, err, MANAGE_STATUS[err])
}
/** B1: the admin role is given / removed by an admin only (403 adminRoleOnly). */
const requireRole = (s, role) => check(role !== 'admin' || s.role === 'admin', 'adminRoleOnly', 403)
const rowOf = async (s, now, id) => {
  const users = await readCollection('users')
  return userRow(users.find((u) => u.id === id), { s, now, users, rights: settingsRights(s) })
}
/**
 * invite { name {ar,en}|string, sex 'f'|'m', mobile 05xxxxxxxx (422 mobileInvalid), email (unique, 409 emailTaken),
 * role (422 roleRequired; admin only from an admin, 403 adminRoleOnly), branchIds 'all'|[ids] (≥ 1, own only for a
 * branch admin; 'all' only from an all-branch admin), clinicId? (doctors: an existing clinic in one of the invite's
 * branches, else 422 invalidBody — Wave 6 review m2) }
 * → a user 'invited' for 7 days (Q33), outbox invite SMS + email. → { user: UserRow }
 */
export async function inviteUser({ body, s, now, user }) {
  const name = biText(body.name)
  check(['f', 'm'].includes(body.sex ?? 'm'), 'invalidBody')
  const mobile = normalizeUserMobile(body.mobile)
  check(USER_MOBILE_RE.test(mobile), 'mobileInvalid', 422)
  check(typeof body.email === 'string' && EMAIL_RE.test(body.email.trim()), 'emailInvalid', 422)
  const email = body.email.trim().toLowerCase()
  check(ROLES.includes(body.role), 'roleRequired', 422)
  requireRole(s, body.role)
  const [users, branches] = await Promise.all([readCollection('users'), readCollection('branches')])
  check(!users.some((u) => u.email?.toLowerCase() === email), 'emailTaken', 409)
  const branchIds = branchIdsFrom(s, body.branchIds, branches)
  const clinicId = body.role === 'doctor' && body.clinicId != null && body.clinicId !== '' ? body.clinicId : null
  if (clinicId != null) {
    const clinic = (await readCollection('clinics')).find((c) => c.id === clinicId)
    check(typeof clinicId === 'string' && clinic && (branchIds === 'all' || branchIds.includes(clinic.branchId)), 'invalidBody', 422)
  }
  const n = users.filter((u) => /^u-\d+$/.test(u.id)).length + 1
  const row = {
    id: `u-${n}`, role: body.role, name, initials: initialsOf(name), sex: body.sex ?? 'm', email, mobile, branchIds, status: 'invited', twoStep: true,
    ...(clinicId ? { clinicId } : {}),
    invitedAt: now, inviteExpiresAt: inviteExpiry(now), invitedBy: user.id, pausedAt: null, pausedBy: null, lastSignInAt: null, devices: [],
    notificationPrefs: {}, prefs: { sidebarCollapsed: false },
  }
  await insertRow('users', row)
  await outbox([{ at: now, kind: 'invite', ref: row.id, to: { userId: row.id }, channels: ['sms', 'email'] }])
  return { user: await rowOf(s, now, row.id) }
}
/** Dev only: invite-accept { id } — the invite is accepted (invited → active; expired → 409 inviteExpired). */
export async function acceptInvite({ body, s, now }) {
  const { u } = await findUser(body.id)
  const st = userStatus(u, now)
  check(st !== 'expired', 'inviteExpired', 409)
  check(st === 'invited', 'notInvited', 409)
  await patchRow('users', u.id, (x) => ({ ...x, status: 'active', acceptedAt: now, inviteExpiresAt: null }))
  return { user: await rowOf(s, now, u.id) }
}
/** resend-invite { id } — invited or expired → valid 7 more days from now (Q33), outbox again. */
export async function resendInvite({ body, s, now }) {
  const { u } = await findUser(body.id)
  await requireManage(s, u, { change: false })
  check(['invited', 'expired'].includes(userStatus(u, now)), 'notInvited', 409)
  await patchRow('users', u.id, (x) => ({ ...x, status: 'invited', inviteExpiresAt: inviteExpiry(now), resentAt: now }))
  await outbox([{ at: now, kind: 'invite', ref: u.id, to: { userId: u.id }, channels: ['sms', 'email'] }])
  return { user: await rowOf(s, now, u.id) }
}
/**
 * user-update { id, role?, branchIds?, title? } — not your own account (409 self); never leaves the org without an
 * all-branch active admin (409 lastAdmin); not the owner (409 owner); admins / the admin role only by an admin (B1).
 * → { user }
 */
export async function updateUser({ body, s, now, user }) {
  const { u, users } = await findUser(body.id)
  check(u.id !== user.id, 'self', 409)
  // A title-only edit isn't a demotion: the owner keeps it editable by whoever may manage them.
  const scoping = ('role' in body && body.role !== u.role) || ('branchIds' in body && JSON.stringify(body.branchIds) !== JSON.stringify(u.branchIds))
  await requireManage(s, u, { change: scoping })
  const f = {}
  if ('role' in body) {
    check(ROLES.includes(body.role), 'roleRequired', 422)
    requireRole(s, body.role)
    f.role = body.role
  }
  if ('branchIds' in body) f.branchIds = branchIdsFrom(s, body.branchIds, await readCollection('branches'))
  if ('title' in body) f.title = body.title == null || body.title === '' ? null : biText(body.title, { code: 'invalidBody' })
  check(Object.keys(f).length > 0, 'noChange', 422)
  const next = { ...u, ...f }
  if (isLastAdmin(u, users)) check(next.role === 'admin' && next.branchIds === 'all', 'lastAdmin', 409)
  await patchRow('users', u.id, (x) => ({ ...x, ...f, updatedAt: now, updatedBy: user.id }))
  return { user: await rowOf(s, now, u.id) }
}
/** user-pause { id } — active → paused (not self 409 self, not the last admin 409 lastAdmin, not the owner 409 owner, 409 alreadyPaused). */
export async function pauseUser({ body, s, now, user }) {
  const { u, users } = await findUser(body.id)
  check(u.id !== user.id, 'self', 409)
  await requireManage(s, u)
  check(u.status !== 'paused', 'alreadyPaused', 409)
  check(userStatus(u, now) === 'active', 'wrongStatus', 409)
  check(!isLastAdmin(u, users), 'lastAdmin', 409)
  await patchRow('users', u.id, (x) => ({ ...x, status: 'paused', pausedAt: now, pausedBy: user.id }))
  return { user: await rowOf(s, now, u.id) }
}
/** user-resume { id } — paused → active (Q9, «رجّع الدخول»; 409 notPaused). */
export async function resumeUser({ body, s, now, user }) {
  const { u } = await findUser(body.id)
  await requireManage(s, u, { change: false })
  check(u.status === 'paused', 'notPaused', 409)
  await patchRow('users', u.id, (x) => ({ ...x, status: 'active', pausedAt: null, pausedBy: null, resumedAt: now, resumedBy: user.id }))
  return { user: await rowOf(s, now, u.id) }
}

// ── Permissions (Q4, Q5) ───────────────────────────────────────────────────────────────────────────────────────
/**
 * permissions-save { values: { [rowKey]: { [role]: 'can'|'view'|'none' } } } (org admin). The admin column is locked.
 * Only rows / roles sent change. Applied at once (next request in the demo; «تنطبق من الدخول الجاي»). → { changed, rows }
 */
export async function savePermissions({ body, s, now, user }) {
  requireOrgAdmin(s)
  const v = body.values
  check(isObj(v), 'invalidBody')
  const keys = PERMISSION_ROWS.map((r) => r.key)
  for (const [k, cells] of Object.entries(v)) {
    check(keys.includes(k) && isObj(cells), 'invalidBody')
    for (const [role, lvl] of Object.entries(cells)) check(EDITABLE_ROLES.includes(role) && PERMISSION_LEVELS.includes(lvl), 'invalidBody')
  }
  let changed = 0
  const rows = await updateCollection('permissions', (all) => {
    const byKey = new Map(all.map((r) => [r.key, r]))
    return PERMISSION_ROWS.map((def) => {
      const r = byKey.get(def.key) ?? { id: def.key, key: def.key, group: def.group, flows: def.flows, defaults: Object.fromEntries(ROLES.map((role) => [role, defaultCell(role, def.key)])) }
      const values = { ...(r.values ?? r.defaults), admin: 'can' }
      for (const [role, lvl] of Object.entries(v[def.key] ?? {})) {
        if (values[role] !== lvl) changed++
        values[role] = lvl
      }
      return { ...r, values, ...(v[def.key] ? { updatedAt: now, updatedBy: user.id } : {}) }
    })
  })
  setAccessOverrides(overridesFrom(rows))
  return { changed, rows: rows.map((r) => ({ key: r.key, values: r.values })) }
}

// ── Payment methods (Q45) ──────────────────────────────────────────────────────────────────────────────────────
/** payment-method { method, on } (org admin). Bank transfer is locked (409 methodLocked); ≥ 1 online method stays on (422 lastMethod). */
export async function savePaymentMethod({ body, s }) {
  requireOrgAdmin(s)
  check(PAYMENT_METHODS.includes(body.method) && typeof body.on === 'boolean', 'invalidBody')
  check(body.method !== 'bankTransfer', 'methodLocked', 409)
  const org = await readCollection('org')
  const next = { ...(org.paymentMethods ?? {}), [body.method]: body.on }
  check(ONLINE_METHODS.some((k) => next[k]), 'lastMethod', 422)
  await updateCollection('org', (o) => ({ ...o, paymentMethods: next }))
  return { methods: next }
}

// ── Bank change (§7.2, Q29–Q31) ────────────────────────────────────────────────────────────────────────────────
const devCode = (otp) => (isDemo() && otp?.code ? { demoCode: otp.code } : {})
const otpView = (otp) => ({ ...otpState(otp, otp?.sentAtMs ? Date.now() - otp.sentAtMs : 0, Date.now()) })
const LOCK_MS = OTP_LOCK_MIN * 60000
/**
 * bank-change (org admin, flow contract-bank):
 *   { step: 'send-code' } — the dialog opened: a fresh 6-digit code to the owner's mobile (outbox bank-otp), valid 10 min,
 *     5 tries. 409 pendingExists while a change waits. → { otp: { state, resendIn, triesLeft }, ownerLast4, demoCode (dev) }
 *     A live code is kept (no new SMS; the current state comes back) — reopening the dialog never resets the tries.
 *   { step: 'resend' } — a new code; 429 resendTooSoon within 60 s of the last code (send-code too).
 *   Wave 6 review M1: 5 wrong tries lock the change for 15 min (429 otpLocked, { lockedFor } minutes); at most 5 codes
 *   per round — the 6th request locks it the same way (429 tooManyCodes); after the lock a new round starts.
 *   { step: 'submit', iban, holder {ar,en}|string, letter {name,size,type}, otp } — 422 ibanInvalid / notSaudi /
 *     sameAccount / holderRequired / letterRequired / letterType / letterTooBig; OTP: 429 otpLocked (the 15-min lock),
 *     410 otpExpired (none or ≥ 10 min), 422 otpWrong (counts a try; the 5th wrong one locks → 429 otpLocked).
 *     → org.bankChange pending, dueAt +1 working day,
 *     appliesFromWeek (Q29, projected from dueAt; fixed again at verification). Outbox to owner + account manager.
 *     → { change }
 * The old account keeps every payout until verified (and until the first week that opens after it, Q29).
 */
export async function bankChange({ body, s, now, user }) {
  requireOrgAdmin(s)
  const org = await readCollection('org')
  check(org.bankChange?.status !== 'pending', 'pendingExists', 409)
  const users = await readCollection('users')
  const owner = users.find((u) => u.id === org.ownerUserId)
  if (body.step === 'send-code' || body.step === 'resend') {
    const cur = otpView(org.bankOtp)
    check(cur.state !== 'locked', 'otpLocked', 429, { lockedFor: cur.lockedFor ?? OTP_LOCK_MIN })
    if (body.step === 'send-code' && cur.state === 'live') return { otp: cur, ownerLast4: owner?.mobile?.slice(-4) ?? null, ...devCode(org.bankOtp) }
    if (org.bankOtp?.sentAtMs) check(cur.resendIn === 0, 'resendTooSoon', 429, { resendIn: cur.resendIn })
    // A round = the codes since the last lock (or the last change). Past OTP_MAX_SENDS → lock + 429 tooManyCodes.
    const prev = org.bankOtp?.lockedUntilMs ? null : org.bankOtp
    const sends = (prev?.sends ?? (prev?.code ? 1 : 0)) + 1
    if (sends > OTP_MAX_SENDS) {
      await updateCollection('org', (o) => ({ ...o, bankOtp: { ...o.bankOtp, code: null, lockedUntilMs: Date.now() + LOCK_MS, sends: 0 } }))
      check(false, 'tooManyCodes', 429, { lockedFor: OTP_LOCK_MIN })
    }
    const bankOtp = { code: String(randomInt(100000, 1000000)), sentAt: now, sentAtMs: Date.now(), tries: 0, sends, by: user.id }
    await updateCollection('org', (o) => ({ ...o, bankOtp }))
    await outbox([{ at: now, kind: 'bank-otp', to: { userId: owner?.id ?? null }, channels: ['sms'] }])
    return { otp: otpView(bankOtp), ownerLast4: owner?.mobile?.slice(-4) ?? null, ...devCode(bankOtp) }
  }
  check(body.step === 'submit', 'invalidBody')
  const v = validateIban(body.iban)
  check(v.ok, v.error ?? 'ibanInvalid', 422)
  check(normalizeIban(org.bank?.iban ?? '') !== v.iban, 'sameAccount', 422)
  const holder = biText(body.holder ?? '', { code: 'holderRequired' })
  const letter = fileMeta(body.letter, { types: LETTER_TYPES, max: LETTER_MAX_BYTES, missing: 'letterRequired', typeCode: 'letterType', sizeCode: 'letterTooBig' })
  // OTP last: a wrong code counts a try (written before the error, outside the change).
  const otp = org.bankOtp
  const st = otpView(otp)
  check(st.state !== 'locked', 'otpLocked', 429, { lockedFor: st.lockedFor ?? OTP_LOCK_MIN })
  check(st.state !== 'none' && st.state !== 'expired', 'otpExpired', 410)
  check(typeof body.otp === 'string' && /^\d{6}$/.test(body.otp), 'otpWrong', 422)
  if (body.otp !== otp.code) {
    const tries = (otp.tries ?? 0) + 1
    // M1: the 5th wrong try drops the code and locks the change for 15 min (a new code can't reset the tries).
    const locked = tries >= OTP_MAX_TRIES
    await updateCollection('org', (o) => ({ ...o, bankOtp: { ...o.bankOtp, tries, ...(locked ? { code: null, lockedUntilMs: Date.now() + LOCK_MS, sends: 0 } : {}) } }))
    if (locked) check(false, 'otpLocked', 429, { lockedFor: OTP_LOCK_MIN, triesLeft: 0 })
    check(false, 'otpWrong', 422, { triesLeft: Math.max(0, OTP_MAX_TRIES - tries) })
  }
  const dueAt = bankCheckDue(now)
  const change = {
    id: `BC-${String((org.bankChangeSeq ?? 0) + 1).padStart(4, '0')}`, iban: v.iban, ibanMasked: maskIban(v.iban), last4: last4Of(v.iban), bankCode: v.bankCode,
    bankName: v.bank, holder, letter, requestedAt: now, requestedBy: user.id, status: 'pending', dueAt, appliesFromWeek: appliesFromWeek(dueAt), decidedAt: null, note: null,
  }
  await updateCollection('org', (o) => ({ ...o, bankChange: change, bankChangeSeq: (o.bankChangeSeq ?? 0) + 1, bankOtp: null }))
  await outbox([
    { at: now, kind: 'bank-change', ref: change.id, to: { userId: owner?.id ?? null }, channels: ['sms', 'email'] },
    { at: now, kind: 'bank-change', ref: change.id, to: { nabdi: 'account-manager' }, channels: ['email'] },
  ])
  const { iban, ...client } = change
  void iban
  return { change: client }
}
/**
 * Dev only: bank-verify { outcome: 'verified'|'rejected', note? } — Nabdi's check of the pending change.
 * verified → org.bank = the new account with fromWeek = the first week that opens after now (Q29), org.bankPrevious = the
 * old one (payoutBankFor pays earlier weeks there). rejected → bankChange.status rejected (the card shows it).
 * Wave 6 review m4: a second change verified before the first one started keeps the first change's bankPrevious (the
 * account this week opened with), so the week's payout account never moves (previousOnVerify).
 * Both write a `bank-change` notification. → { outcome, fromWeek }
 */
export async function verifyBank({ body, s, now }) {
  requireOrgAdmin(s)
  check(['verified', 'rejected'].includes(body.outcome), 'invalidBody')
  check(body.note == null || str(body.note, 500), 'invalidBody')
  const org = await readCollection('org')
  const ch = org.bankChange
  check(ch?.status === 'pending', 'noPending', 409)
  const fromWeek = body.outcome === 'verified' ? appliesFromWeek(now) : null
  await updateCollection('org', (o) => {
    const decided = { ...o.bankChange, status: body.outcome, decidedAt: now, note: body.note ?? null, appliesFromWeek: fromWeek }
    if (body.outcome === 'rejected') return { ...o, bankChange: decided }
    const bank = { name: ch.bankName, holder: ch.holder, ibanMasked: ch.ibanMasked, last4: ch.last4, verified: true, iban: ch.iban, bankCode: ch.bankCode, verifiedAt: now, fromWeek }
    return { ...o, bankPrevious: previousOnVerify(o, now), bank, bankChange: decided }
  })
  await addNotification({ kind: 'bank-change', ref: ch.id, data: { outcome: body.outcome, last4: ch.last4, fromWeek } }, { now })
  return { outcome: body.outcome, fromWeek }
}

// ── Notification preferences (§7.5, Q24, Q25, Q43) ─────────────────────────────────────────────────────────────
const prefScope = (s, scope) => {
  check(['mine', 'facility'].includes(scope ?? 'mine'), 'invalidBody')
  if (scope === 'facility') requireOrgAdmin(s)
  return scope ?? 'mine'
}
/** notification-prefs { scope 'mine'|'facility', event, channel, on } — saves at once; locked cells 409 locked. */
export async function savePref({ body, s, user }) {
  const scope = prefScope(s, body.scope)
  check(PREF_EVENTS.includes(body.event) && PREF_CHANNELS.includes(body.channel) && typeof body.on === 'boolean', 'invalidBody')
  check(!isLocked(body.event, body.channel), 'locked', 409)
  const set = (p = {}) => ({ ...p, events: { ...(p.events ?? {}), [body.event]: { ...(p.events?.[body.event] ?? {}), [body.channel]: body.on } } })
  if (scope === 'facility') await updateCollection('org', (o) => ({ ...o, notificationDefaults: set(o.notificationDefaults) }))
  else await patchRow('users', user.id, (u) => ({ ...u, notificationPrefs: set(u.notificationPrefs) }))
  return { scope, event: body.event, channel: body.channel, on: body.on }
}
/** quiet-hours { scope, on, from, to } — 30-min steps (422 timeInvalid), from ≠ to (422 sameTime); midnight crossing ok. */
export async function saveQuiet({ body, s, user }) {
  const scope = prefScope(s, body.scope)
  check(typeof body.on === 'boolean', 'invalidBody')
  const err = quietError({ from: body.from, to: body.to })
  check(!err, err, 422)
  const quiet = { on: body.on, from: body.from, to: body.to }
  if (scope === 'facility') await updateCollection('org', (o) => ({ ...o, notificationDefaults: { ...(o.notificationDefaults ?? {}), quiet } }))
  else await patchRow('users', user.id, (u) => ({ ...u, notificationPrefs: { ...(u.notificationPrefs ?? {}), quiet } }))
  return { scope, quiet }
}

// ── Booking channels (Q27) ─────────────────────────────────────────────────────────────────────────────────────
/**
 * channel { channel, on, branchId? } — with branchId: that branch's cell (its admin or an org admin); without: the card
 * switch = every branch (org admin, 403 orgOnly). Each branch keeps ≥ 1 channel on (422 lastChannel). Same data as
 * Schedule › Rules (branches[].channelsOff). Existing bookings are untouched; only new slots stop.
 * → { branches: [{ id, channelsOff }] }
 */
export async function saveChannel({ body, s }) {
  check(BOOKING_CHANNELS.includes(body.channel) && typeof body.on === 'boolean', 'invalidBody')
  const branches = await readCollection('branches')
  let ids
  if (body.branchId == null) {
    requireOrgAdmin(s)
    ids = branches.map((b) => b.id)
  } else {
    check(branches.some((b) => b.id === body.branchId), 'notFound')
    requireBranch(s, body.branchId)
    ids = [body.branchId]
  }
  const nextOff = (b) => {
    const off = new Set(b.channelsOff ?? [])
    if (body.on) off.delete(body.channel)
    else off.add(body.channel)
    return BOOKING_CHANNELS.filter((c) => off.has(c))
  }
  for (const b of branches.filter((x) => ids.includes(x.id))) check(keepsAChannel(nextOff(b)), 'lastChannel', 422, { branchId: b.id })
  const out = await updateCollection('branches', (rows) => rows.map((b) => (ids.includes(b.id) ? { ...b, channelsOff: nextOff(b) } : b)))
  return { branches: out.filter((b) => ids.includes(b.id)).map((b) => ({ id: b.id, channelsOff: b.channelsOff })) }
}
