import 'server-only'
import { readCollection } from './store'
import { nowFor } from './clock'
import { contractRates } from './contract'
import { weekSummary } from './finance'
import { ROLES, ROLE_LABELS, access, PERMISSION_ROWS, EDITABLE_ROLES, defaultCell } from '@/lib/domain/roles'
import { breakdown } from '@/lib/domain/commission'
import { ratingAverage } from '@/lib/domain/reviews'
import { settlementWeek, weekStart } from '@/lib/domain/settlement'
import { specialtyOf, SPECIALTY_COUNT } from '@/lib/domain/specialties'
import { isBookable } from '@/lib/domain/services'
import {
  BOOKING_CHANNELS, CITIES, CITY_NAMES, CLINICS_FIRST, FACILITY_TYPES, LOCKED, PAYMENT_METHODS, PREF_CHANNELS, PREF_GROUPS, QUIET_TIMES,
  USERS_PER_PAGE, assignableBranches, branchModulesLabel, branchStatus, channelOnAnywhere, doctorLine, facilityPrefs, inviteDaysLeft,
  isLastAdmin, isOrgAdmin, manageError, maskUserMobile, methodOn, mobileLast4, modulesOf, nabdiSwitch, openHomeCareItems, openHomeCareVisits, otpState, payoutNote, prefsFor,
  rolesAssignable, sortUsers, userStatus,
} from '@/lib/domain/settings'
import { effectiveStatus } from '@/lib/domain/pause'

/**
 * Settings reads (Wave 6 map §6–§7). Pass `await getSession()`. Every section is readable by every role (nav per
 * sections.js); writes are gated per the rights below (Q28: org-wide sections need an admin on every branch; a branch
 * admin edits their branches, their clinics, users whose branches ⊆ theirs, and their channel cells). Read-only
 * controls render disabled with `settings.readOnlyTip` («هذي لمدير النظام بس»).
 *
 * settingsRights(s) → { orgAdmin, facility (org facility info + add branch + permissions), branches (edit own branch rows),
 *   clinics, users, permissions, contractBank: 'full'|'read'|'none', bankChange, methods, channelsMaster, channelsBranch,
 *   prefsFacility, branchIds (the user's branches) }
 */
export function settingsRights(s) {
  const org = isOrgAdmin(s.user, s.role)
  const fac = access(s.role, 'facility') === 'full'
  const up = access(s.role, 'users-permissions') === 'full'
  const cb = access(s.role, 'contract-bank')
  const ch = access(s.role, 'booking-channels') === 'full'
  return {
    orgAdmin: org,
    facility: fac && org,
    branches: fac,
    clinics: fac,
    users: up,
    permissions: up && org,
    contractBank: cb === 'full' ? (org ? 'full' : 'read') : cb === 'none' ? 'none' : 'read',
    bankChange: cb === 'full' && org,
    methods: cb === 'full' && org,
    channelsMaster: ch && org,
    channelsBranch: ch,
    prefsFacility: access(s.role, 'notification-prefs') === 'full' && org,
    branchIds: s.branches.map((b) => b.id),
  }
}
const mineIds = (s) => new Set(s.branches.map((b) => b.id))
const short = (b) => b?.short ?? b?.name ?? null
const personName = (u) => (u ? { id: u.id, name: u.name, initials: u.initials ?? null, sex: u.sex ?? null } : null)

// ── Facility info ──────────────────────────────────────────────────────────────────────────────────────────────
/**
 * facilityPage(s) → { org: { name, initial, typeKey, type, mohLicence, cr, vat, unifiedNumber, email, website, address,
 *   about, logo, photos, profileUrl, verified }, counts: { branches, clinics }, rating: { avg (1 decimal), count } (Wave 5
 *   D11: reviewStats, 4.6 · 1,284), lastEdit: { at, by: { name } }|null, types: FACILITY_TYPES, rights }
 */
export async function facilityPage(s) {
  const [org, branches, clinics, stats, users] = await Promise.all(['org', 'branches', 'clinics', 'reviewStats', 'users'].map((c) => readCollection(c)))
  const by = users.find((u) => u.id === org.lastEdit?.by)
  return {
    org: {
      name: org.name, initial: org.initial, typeKey: org.typeKey, type: org.type, mohLicence: org.mohLicence, cr: org.cr, vat: org.vat,
      unifiedNumber: org.unifiedNumber, email: org.email, website: org.website, address: org.address, about: org.about,
      logo: org.logo ?? null, photos: org.photos ?? [], profileUrl: org.profileUrl, verified: Boolean(org.verified),
    },
    counts: { branches: branches.length, clinics: clinics.length },
    rating: { avg: ratingAverage(stats?.dist).avg, count: stats?.count ?? 0 },
    lastEdit: org.lastEdit ? { at: org.lastEdit.at, by: by ? { id: by.id, name: by.name } : null } : null,
    types: FACILITY_TYPES,
    rights: settingsRights(s),
  }
}

// ── Branches ───────────────────────────────────────────────────────────────────────────────────────────────────
/**
 * branchesPage(s) → { rows: BranchRow[], cities: [{ key, name }], rights }
 * BranchRow = { id, name, short, main, address, phone, cityKey, city, district, licence, status: { kind accepting|paused|
 *   pending-licence, until }, clinics (count), modulesOff, modules: { bookings, homeCare, services }, modulesLabel
 *   (all|noHomeCare|clinicsOnly|noServices), channelsOff, openVisits (open home-care visits + active plans, for the Q3
 *   alert), canEdit (Q28) }
 * Every branch of the org is listed (3); a branch admin can edit their own rows only.
 */
export async function branchesPage(s) {
  const now = nowFor(s.settings)
  const [branches, clinics, visits, plans] = await Promise.all(['branches', 'clinics', 'visits', 'carePlans'].map((c) => readCollection(c)))
  const rights = settingsRights(s)
  const mine = mineIds(s)
  return {
    rows: branches.map((b) => ({
      id: b.id, name: b.name, short: short(b), main: Boolean(b.main), address: b.address, phone: b.phone, cityKey: b.cityKey ?? null, city: b.city,
      district: b.district ?? null, licence: b.licence ?? null, status: branchStatus(b, effectiveStatus(b.bookingsStatus, now)),
      clinics: clinics.filter((c) => c.branchId === b.id).length, modulesOff: b.modulesOff ?? [], modules: modulesOf(b.modulesOff ?? []),
      modulesLabel: branchModulesLabel(b.modulesOff), channelsOff: b.channelsOff ?? [],
      openVisits: openHomeCareVisits(b.id, visits),
      canEdit: rights.branches && (rights.orgAdmin || mine.has(b.id)),
    })),
    cities: CITIES.map((k) => ({ key: k, name: CITY_NAMES[k] })),
    rights,
  }
}

// ── Clinics ────────────────────────────────────────────────────────────────────────────────────────────────────
/**
 * clinicsPage(s, { branch, status = 'all'|'visible'|'hidden', all = false }) → {
 *   branch (id; default the working branch), branches: [{ id, name, count }], status, total (in branch + status),
 *   shown, first: 8, specialtyCount: 33, rows: ClinicRow[] (first 8 unless `all`), doctors: [{ id, name, sex }] (the
 *   branch's doctors, for the sheet), rights }
 * ClinicRow = { id, branchId, name, specialtyCode, specialty {ar,en}|null (the list's short label; null = «مو موجود في
 *   نبضي»), doctorIds, doctors: doctorLine (Q14, computed from users.clinicId), therapists (PT units: practitioners with
 *   profession physio in the branch), services (live services of the clinic, Q14), onNabdi, nabdi: { allowed, reason },
 *   location, canEdit }
 */
export async function clinicsPage(s, { branch = null, status = 'all', all = false } = {}) {
  const [branches, clinics, users, services, practitioners] = await Promise.all(['branches', 'clinics', 'users', 'services', 'practitioners'].map((c) => readCollection(c)))
  const rights = settingsRights(s)
  const id = branches.some((b) => b.id === branch) ? branch : (s.branch?.id ?? branches[0]?.id)
  const st = ['visible', 'hidden'].includes(status) ? status : 'all'
  const inBranch = clinics.filter((c) => c.branchId === id)
  const filtered = inBranch.filter((c) => (st === 'visible' ? c.onNabdi : st === 'hidden' ? !c.onNabdi : true))
  const doctorsOf = (c) => users.filter((u) => u.role === 'doctor' && u.clinicId === c.id && u.status !== 'invited')
  const rows = filtered.map((c) => {
    const docs = doctorsOf(c)
    const live = services.filter((x) => x.clinicId === c.id && isBookable(x)).length
    const spec = specialtyOf(c.specialtyCode)
    return {
      id: c.id, branchId: c.branchId, name: c.name, specialtyCode: c.specialtyCode ?? null, specialty: spec?.name ?? null,
      doctorIds: docs.map((u) => u.id), doctors: doctorLine(docs.map((u) => ({ name: u.name, sex: u.sex }))),
      therapists: c.specialtyCode === 'PT' ? practitioners.filter((p) => p.branchId === c.branchId && p.profession === 'physio').length : null,
      services: live, onNabdi: Boolean(c.onNabdi), nabdi: nabdiSwitch({ specialtyCode: c.specialtyCode, liveServices: live }),
      location: c.location ?? null, canEdit: rights.clinics && (rights.orgAdmin || mineIds(s).has(c.branchId)),
    }
  })
  return {
    branch: id,
    branches: branches.map((b) => ({ id: b.id, name: b.name, short: short(b), count: clinics.filter((c) => c.branchId === b.id).length })),
    status: st, total: rows.length, shown: all ? rows.length : Math.min(CLINICS_FIRST, rows.length), first: CLINICS_FIRST, specialtyCount: SPECIALTY_COUNT,
    rows: all ? rows : rows.slice(0, CLINICS_FIRST),
    doctors: users.filter((u) => u.role === 'doctor' && u.status !== 'invited' && (u.branchIds === 'all' || u.branchIds?.includes(id))).map((u) => ({ id: u.id, name: u.name, sex: u.sex, clinicId: u.clinicId ?? null })),
    rights,
  }
}

// ── Users ──────────────────────────────────────────────────────────────────────────────────────────────────────
/**
 * usersPage(s, { page = 1 }) → { stats: { users, branches, roles: 6, pending: { count, daysLeft (nearest, ceil) },
 *   twoStep: 'all' }, rows: UserRow[8], page, pages, total, from, to, perPage, roles, branches: [{ id, name, short }],
 *   assignable (branch ids this user may hand out), rights }
 * `roles` = the roles this user may hand out (Wave 6 review B1: the admin role only by an admin).
 * UserRow = { id, name, initials, sex, email, mobileMasked («05•• ••• 2290», Q44), role, title (gendered {ar,en}|null),
 *   roleLabel (ROLE_LABELS), branchIds ('all'|[]), status: active|invited|expired|paused, daysLeft (invited), self,
 *   can: { edit, pause, resume, resend } }
 */
export async function usersPage(s, { page = 1 } = {}) {
  const now = nowFor(s.settings)
  const [users, branches] = await Promise.all([readCollection('users'), readCollection('branches')])
  const rights = settingsRights(s)
  const sorted = sortUsers(users)
  const total = sorted.length
  const pages = Math.max(1, Math.ceil(total / USERS_PER_PAGE))
  const p = Math.min(Math.max(1, Number(page) || 1), pages)
  const slice = sorted.slice((p - 1) * USERS_PER_PAGE, p * USERS_PER_PAGE)
  const invited = users.filter((u) => userStatus(u, now) === 'invited')
  const days = invited.map((u) => inviteDaysLeft(u, now)).filter((d) => d != null)
  return {
    stats: { users: total, branches: branches.length, roles: ROLES.length, pending: { count: invited.length, daysLeft: days.length ? Math.min(...days) : null }, twoStep: users.every((u) => u.twoStep !== false) ? 'all' : 'some' },
    rows: slice.map((u) => userRow(u, { s, now, users, rights, ownerId: s.org?.ownerUserId ?? null })),
    page: p, pages, total, perPage: USERS_PER_PAGE, from: total ? (p - 1) * USERS_PER_PAGE + 1 : 0, to: Math.min(p * USERS_PER_PAGE, total),
    roles: rolesAssignable(s.role, ROLES).map((r) => ({ key: r, label: ROLE_LABELS[r] })),
    branches: branches.map((b) => ({ id: b.id, name: b.name, short: short(b) })),
    assignable: assignableBranches(s.user, branches),
    rights,
  }
}
/**
 * One users-table row (also returned by the user actions). `can` follows the action rules (Wave 6 review B1 / m5):
 * `manageError` — the owner is never paused / edited, a non-admin never manages an admin, only an all-branch admin
 * manages another all-branch admin, and the target's branches must all be the caller's.
 */
export function userRow(u, { s, now, users, rights = settingsRights(s), ownerId = null }) {
  const st = userStatus(u, now)
  const self = u.id === s.user?.id
  const ctx = { actor: s.user, actorRole: s.role, target: u, ownerId }
  const manage = rights.users && !manageError({ ...ctx, change: false })
  const change = manage && !manageError(ctx)
  return {
    id: u.id, name: u.name, initials: u.initials, sex: u.sex ?? null, email: u.email, mobileMasked: maskUserMobile(u.mobile),
    role: u.role, title: u.title ?? null, roleLabel: ROLE_LABELS[u.role] ?? null, branchIds: u.branchIds, status: st,
    daysLeft: st === 'invited' ? inviteDaysLeft(u, now) : null, invitedAt: u.invitedAt ?? null, pausedAt: u.pausedAt ?? null, self,
    can: {
      edit: change && !self,
      pause: change && !self && st === 'active' && !isLastAdmin(u, users),
      resume: manage && st === 'paused',
      resend: manage && (st === 'invited' || st === 'expired'),
    },
  }
}

// ── Permissions ────────────────────────────────────────────────────────────────────────────────────────────────
/**
 * permissionsPage(s) → { groups: [{ key, rows: [{ key, label, flows, values: { role: can|view|none }, defaults }] }],
 *   roles: ROLES (admin column locked), editable: EDITABLE_ROLES, canEdit (admin on every branch) }
 * Q4: saving changes access at once (next request), through roles.js overridesFrom.
 */
export async function permissionsPage(s) {
  const rows = await readCollection('permissions')
  const byKey = new Map(rows.map((r) => [r.key, r]))
  const out = PERMISSION_ROWS.map((r) => {
    const saved = byKey.get(r.key)
    const defaults = Object.fromEntries(ROLES.map((role) => [role, defaultCell(role, r.key)]))
    return { key: r.key, group: r.group, label: saved?.label ?? null, flows: r.flows, values: { ...defaults, ...(saved?.values ?? {}), admin: 'can' }, defaults }
  })
  const groups = []
  for (const r of out) {
    let g = groups.find((x) => x.key === r.group)
    if (!g) groups.push((g = { key: r.group, rows: [] }))
    g.rows.push(r)
  }
  return { groups, roles: ROLES, editable: EDITABLE_ROLES, canEdit: settingsRights(s).permissions }
}

// ── Contract ───────────────────────────────────────────────────────────────────────────────────────────────────
/**
 * contractPage(s) → { contract: { no, status, startHijri, renewsHijri, noticeDays, settlement }, manager: { name, initials,
 *   title }, rates (the org contract, S8 — render %, never hard-code), example: breakdown(250.00, Nabdi online) (= earn
 *   214.06 with the 15% VAT on commission and fee, v1.1), org: { name, vat, cr, address }, rights }
 */
export async function contractPage(s) {
  const [org, rates] = await Promise.all([readCollection('org'), contractRates()])
  const c = org.contract ?? {}
  return {
    contract: { no: c.no, status: c.status ?? 'active', startHijri: c.startHijri ?? null, renewsHijri: c.renewsHijri ?? null, noticeDays: c.noticeDays, settlement: c.settlement },
    manager: c.accountManager ?? null,
    rates,
    example: breakdown(25000, { channel: 'nabdi', payment: 'online', rates }),
    org: { name: org.name, vat: org.vat, cr: org.cr, address: org.address, holder: org.bank?.holder ?? null },
    rights: settingsRights(s),
  }
}

// ── Bank & collection ──────────────────────────────────────────────────────────────────────────────────────────
/**
 * bankPage(s) → {
 *   bank: { name, holder, ibanMasked, last4, verified, bankCode } (current account; never the full IBAN),
 *   last: { amountHalalas, at (sentAt), week } | null (the latest transfer sent: 18,660.00 on 4 Rajab, Wave 5 D3),
 *   next: { amountHalalas, payday, week, payout: payoutNote | null } (the collecting week's net, «(تقريبًا)»: 2,464.50, 11 Rajab),
 *   change: null | { id, ibanMasked, last4, bankName, holder, letter, requestedAt, requestedBy, status, dueAt,
 *     appliesFromWeek, decidedAt, note },
 *   currentPayday (Q29: the payday that stays on the current account, «تسوية 11 رجب تنزل في الحساب الحالي»),
 *   owner: { last4 } (the OTP goes to org.ownerUserId's mobile, Q30), otp: { state, resendIn, triesLeft },
 *   methods: { mada, cards, applePay, tamara, payAtClinic, bankTransfer: { on, locked } } as on/off keys + madaPct,
 *   gateway: 'myfatoorah', rights }
 * Branch-scoped users (not org admins / accountants on all branches) get bank: null (Wave 5 S6).
 */
export async function bankPage(s) {
  const now = nowFor(s.settings)
  const [org, users, transfers] = await Promise.all([readCollection('org'), readCollection('users'), readCollection('transfers')])
  const rights = settingsRights(s)
  const orgView = s.user?.branchIds === 'all' && ['admin', 'accountant'].includes(s.role)
  const b = org.bank
  const sent = [...transfers].filter((t) => t.sentAt && t.sentAt <= now).sort((x, y) => (x.sentAt < y.sentAt ? 1 : -1))[0] ?? null
  const collecting = weekStart(now)
  const [lastW, nextW] = await Promise.all([sent ? weekSummary(sent.weekStart, now) : null, weekSummary(collecting, now)])
  const owner = users.find((u) => u.id === org.ownerUserId)
  const ch = org.bankChange
  const elapsed = org.bankOtp?.sentAtMs ? Date.now() - org.bankOtp.sentAtMs : 0
  // M1: the 15-min lock (5 wrong tries / too many codes) reads real time too.
  return {
    bank: orgView && b ? { name: b.name, holder: b.holder, ibanMasked: b.ibanMasked, last4: b.last4, verified: Boolean(b.verified), bankCode: b.bankCode ?? null } : null,
    last: orgView && sent ? { amountHalalas: lastW.net, at: sent.sentAt, week: sent.weekStart } : null,
    // payout: the collecting week's bank note (Q29) — 'starts' = this payday still goes to previousLast4.
    next: orgView ? { amountHalalas: nextW.net, payday: settlementWeek(collecting).payday, week: collecting, payout: payoutNote(org, collecting) } : null,
    change: orgView && ch ? { id: ch.id, ibanMasked: ch.ibanMasked, last4: ch.last4, bankName: ch.bankName, holder: ch.holder, letter: ch.letter, requestedAt: ch.requestedAt, requestedBy: ch.requestedBy, status: ch.status, dueAt: ch.dueAt, appliesFromWeek: ch.appliesFromWeek, decidedAt: ch.decidedAt ?? null, note: ch.note ?? null } : null,
    currentPayday: settlementWeek(collecting).payday,
    owner: { last4: mobileLast4(owner?.mobile) },
    otp: { ...otpState(org.bankOtp, elapsed, Date.now()) },
    methods: { ...Object.fromEntries(PAYMENT_METHODS.map((k) => [k, methodOn(org.paymentMethods, k)])), bankTransferLocked: Boolean(org.paymentMethods?.bankTransfer?.locked), madaPct: org.paymentStats?.madaPct ?? null },
    gateway: 'myfatoorah',
    rights,
  }
}

// ── Notification preferences ───────────────────────────────────────────────────────────────────────────────────
/**
 * prefsPage(s, { scope = 'mine'|'facility' }) → { scope (facility only for prefsFacility, else mine), canFacility,
 *   groups: PREF_GROUPS, channels: PREF_CHANNELS, events: { [event]: { [channel]: bool } }, locked: LOCKED, quiet: { on, from,
 *   to }, quietTimes (30-min steps), contact: { mobileMasked, whatsapp: 'same', email } }
 */
export async function prefsPage(s, { scope = 'mine' } = {}) {
  const org = await readCollection('org')
  const canFacility = settingsRights(s).prefsFacility
  const sc = scope === 'facility' && canFacility ? 'facility' : 'mine'
  const p = sc === 'facility' ? facilityPrefs(org) : prefsFor(s.user, org)
  return {
    scope: sc, canFacility, groups: PREF_GROUPS, channels: PREF_CHANNELS, events: p.events, locked: LOCKED, quiet: p.quiet, quietTimes: QUIET_TIMES,
    contact: { mobileMasked: maskUserMobile(s.user?.mobile), whatsapp: 'same', email: s.user?.email ?? null },
  }
}

// ── Booking channels ───────────────────────────────────────────────────────────────────────────────────────────
/**
 * channelsPage(s) → { cards: [{ key nabdi|online|walkin, on (any branch, Q27), bookings30d, share, rate (commission),
 *   embed (online: 'https://nabdi.sa/w/taiba') }], branches: [{ id, name, short, channelsOff, paused: { until }|null,
 *   canEdit }], rights }
 */
export async function channelsPage(s) {
  const now = nowFor(s.settings)
  const [org, branches, rates] = await Promise.all([readCollection('org'), readCollection('branches'), contractRates()])
  const rights = settingsRights(s)
  const mine = mineIds(s)
  return {
    cards: BOOKING_CHANNELS.map((k) => ({
      key: k, on: channelOnAnywhere(branches, k), bookings30d: org.channels?.[k]?.bookings30d ?? 0, share: org.channels?.[k]?.share ?? 0,
      rate: rates.commission?.[k] ?? 0, embed: k === 'online' ? `https://${org.channels?.online?.embed ?? 'nabdi.sa/w/taiba'}` : null,
    })),
    branches: branches.map((b) => {
      const st = branchStatus(b, effectiveStatus(b.bookingsStatus, now))
      return { id: b.id, name: b.name, short: short(b), channelsOff: b.channelsOff ?? [], paused: st.kind === 'paused' ? { until: st.until } : null, canEdit: rights.channelsBranch && (rights.orgAdmin || mine.has(b.id)) }
    }),
    rights,
  }
}
