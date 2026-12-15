// Route-level tests of the Wave 6 actions (Settings + Notifications + Help) and the Q3 module switch.
// Same harness as wave5-routes.test.js: scratch store (PP_DATA_DIR), mocked Next request APIs, role from the mocked
// `pp_as` cookie (admin → u-sarah, accountant → u-abdulaziz, receptionist → u-noura, doctor → u-khalid, field → u-mona).
// role null → no cookie → settings.currentUserId (used for the branch admins u-turki / u-amal and u-maha).
import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const env = vi.hoisted(() => ({ role: 'admin' }))
process.env.PP_DATA_DIR = mkdtempSync(path.join(os.tmpdir(), 'pp-w6-'))

vi.mock('server-only', () => ({}))
vi.mock('next/server', () => ({ connection: async () => {} }))
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: (k) => (k === 'pp_as' && env.role ? { value: env.role } : undefined) }),
}))
vi.mock('next-intl/server', () => ({ getLocale: async () => 'en' }))
vi.mock('@/i18n/navigation', () => ({
  redirect: ({ href, locale }) => {
    throw Object.assign(new Error('REDIRECT'), { href, locale })
  },
}))

const { resetStore, readCollection, updateCollection } = await import('@/lib/server/store')
const { getSession } = await import('@/lib/server/session')
const SET = await import('@/lib/server/settings')
const NOTE = await import('@/lib/server/notifications')
const HELP = await import('@/lib/server/help')
const BOOK = await import('@/lib/server/bookings')
const { setAccessOverrides, access } = await import('@/lib/domain/roles')

const MODULES = {
  settings: [
    'facility-save', 'logo', 'photo', 'branch-save', 'branch-verify', 'clinic-save', 'clinic-visibility', 'invite', 'invite-accept', 'resend-invite',
    'user-update', 'user-pause', 'user-resume', 'permissions-save', 'payment-method', 'bank-change', 'bank-verify', 'notification-prefs', 'quiet-hours', 'channel',
  ],
  notifications: ['read', 'not-me'],
  help: ['ticket', 'feedback', 'tour-start'],
  'home-care': ['assign', 'field-event'],
  finance: ['transfer-step'],
}
const routes = {}
for (const [m, names] of Object.entries(MODULES)) for (const n of names) routes[`${m}/${n}`] = (await import(`@/app/api/actions/${m}/${n}/route.js`)).POST
const HOST = 'localhost:3400'
async function call(name, body, { role = 'admin', headers = {} } = {}) {
  env.role = role
  const req = new Request(`http://${HOST}/api/actions/${name}`, { method: 'POST', headers: { 'content-type': 'application/json', host: HOST, ...headers }, body: JSON.stringify(body) })
  const res = await routes[name](req)
  return { status: res.status, json: await res.json() }
}
const row = async (c, id) => (await readCollection(c)).find((r) => r.id === id)
async function sessionAs(role) {
  env.role = role
  return getSession()
}
/** Sign in as a seeded user by id (no cookie → settings.currentUserId). */
async function as(userId) {
  env.role = null
  await updateCollection('settings', (st) => ({ ...st, currentUserId: userId }))
}
const IBAN_OK = 'SA35 1000 0000 1234 5678 9012'
const LETTER = { name: 'letter.pdf', size: 120000, type: 'application/pdf' }

beforeEach(async () => {
  setAccessOverrides(null)
  await resetStore()
})
afterAll(async () => {
  await resetStore()
  rmSync(process.env.PP_DATA_DIR, { recursive: true, force: true })
})

describe('guards and Q28 rights', () => {
  it('roles: receptionist can’t invite; accountant reads the bank but can’t change it; any role marks read', async () => {
    expect((await call('settings/invite', {}, { role: 'receptionist' })).status).toBe(403)
    expect((await call('settings/bank-change', { step: 'send-code' }, { role: 'accountant' })).status).toBe(403)
    const s = await sessionAs('accountant')
    expect((await SET.bankPage(s)).bank.last4).toBe('4417')
    expect(SET.settingsRights(s).contractBank).toBe('read')
    expect((await call('notifications/read', { all: true }, { role: 'field' })).status).toBe(200)
  })
  it('branch admin (Turki, Al Naseem): org sections 403 orgOnly; own branch editable; others forbidden; own branches only on invite', async () => {
    await as('u-turki')
    const o = { role: null }
    expect((await call('settings/facility-save', { email: 'a@b.sa' }, o)).json.error).toBe('orgOnly')
    expect((await call('settings/permissions-save', { values: {} }, o)).json.error).toBe('orgOnly')
    expect((await call('settings/branch-save', { name: { ar: 'فرع جديد', en: 'New' }, cityKey: 'riyadh', phone: '011 222 3333', licence: '1448-RYD-20999' }, o)).json.error).toBe('orgOnly')
    const naseem = await row('branches', 'naseem')
    const keep = { id: 'naseem', name: naseem.name, cityKey: naseem.cityKey, district: naseem.district, phone: naseem.phone, licence: naseem.licence, modules: { homeCare: true, services: true } }
    expect((await call('settings/branch-save', keep, o)).status).toBe(200)
    const az = await row('branches', 'aziziyah')
    expect((await call('settings/branch-save', { ...keep, id: 'aziziyah', name: az.name, licence: az.licence }, o)).status).toBe(403)
    const inv = { name: { ar: 'ريم', en: 'Reem' }, sex: 'f', mobile: '0551110000', email: 'reem@taiba.sa', role: 'receptionist' }
    expect((await call('settings/invite', { ...inv, branchIds: ['aziziyah'] }, o)).json.error).toBe('branchNotYours')
    expect((await call('settings/invite', { ...inv, branchIds: 'all' }, o)).json.error).toBe('branchNotYours')
    expect((await call('settings/invite', { ...inv, branchIds: ['naseem'] }, o)).json.user).toMatchObject({ status: 'invited', daysLeft: 7, mobileMasked: '05•• ••• 0000' })
    const s = await getSession()
    expect(SET.settingsRights(s)).toMatchObject({ orgAdmin: false, facility: false, branches: true, permissions: false, contractBank: 'read', bankChange: false })
  })
  it('user mobiles never leave the server raw', async () => {
    const s = await sessionAs('admin')
    const page = await SET.usersPage(s)
    expect(JSON.stringify(page)).not.toContain('0551232290')
    expect(page.rows.find((r) => r.id === 'u-sarah').mobileMasked).toBe('05•• ••• 2290')
  })
})

describe('Q3: switching Home care off stops only NEW items', () => {
  it('Aziziyah off → «closing down»; NB-HV-4821 still finishes and settles; assign still works (v1.1); on again', async () => {
    const az = await row('branches', 'aziziyah')
    const body = { id: 'aziziyah', name: az.name, cityKey: az.cityKey, district: az.district, phone: az.phone, licence: az.licence, modules: { homeCare: false, services: true } }
    const r = await call('settings/branch-save', body)
    expect(r.json.branch.modulesOff).toEqual(['home-care'])
    // Wave 6 review M3: 45 open visits + plans → «closing down», not hidden (pages load, creates refused).
    const off = await sessionAs('admin')
    expect(off.hiddenModules).not.toContain('home-care')
    expect(off.closingModules).toEqual(['home-care'])
    // finishing actions carry on
    expect((await call('home-care/field-event', { id: 'NB-HV-4821', event: 'arrived' })).json.visit.status).toBe('in-session')
    const code = (await row('visits', 'NB-HV-4821')).code
    expect((await call('home-care/field-event', { id: 'NB-HV-4821', event: 'confirm', code })).json.ok).toBe(true)
    const done = await call('home-care/field-event', { id: 'NB-HV-4821', event: 'done' })
    expect(done.json.visit).toMatchObject({ status: 'done', money: { status: 'due', weekStart: '2026-12-13', via: 'settlement' } })
    // v1.1 decision 5: assigning an open visit carries on; create paths stop
    expect((await call('home-care/assign', { id: 'NB-HV-4825', practitionerId: 'pr-nawaf' })).status).toBe(200)
    expect((await sessionAs('admin')).closingBranches['home-care']).toEqual([expect.objectContaining({ id: 'aziziyah' })])
    // the branch sheet shows how many open items carry on
    const page = await SET.branchesPage(await sessionAs('admin'))
    expect(page.rows.find((b) => b.id === 'aziziyah')).toMatchObject({ modulesLabel: 'noHomeCare', modules: { homeCare: false, bookings: true } })
    await call('settings/branch-save', { ...body, modules: { homeCare: true, services: true } })
    expect((await sessionAs('admin')).hiddenModules).not.toContain('home-care')
  })
  it('Q2: Sharaie users keep Bookings (services catalogue reads are not module-gated)', async () => {
    await as('u-maha')
    const s = await getSession()
    expect(s.branch.id).toBe('sharaie')
    expect(s.hiddenModules).toEqual(expect.arrayContaining(['home-care', 'services']))
    expect(s.hiddenModules).not.toContain('bookings')
    await expect(BOOK.servicesFor(s, {})).resolves.toBeInstanceOf(Array)
    await expect(BOOK.doctorsFor(s, {})).resolves.toBeInstanceOf(Array)
  })
})

describe('bank change (§7.2, Q29–Q31)', () => {
  it('send code → errors → submit pending; the old account keeps paying; verify swaps from the next week', async () => {
    const sent = await call('settings/bank-change', { step: 'send-code' })
    expect(sent.json).toMatchObject({ otp: { state: 'live', triesLeft: 5 }, ownerLast4: '2290' })
    const code = sent.json.demoCode
    expect(code).toMatch(/^\d{6}$/)
    expect((await call('settings/bank-change', { step: 'resend' })).json.error).toBe('resendTooSoon')
    const base = { step: 'submit', iban: IBAN_OK, holder: { ar: 'شركة طيبة', en: 'Taiba Co.' }, letter: LETTER, otp: code }
    expect((await call('settings/bank-change', { ...base, iban: 'SA44 1000 0000 1234 5678 9012' })).json.error).toBe('ibanInvalid')
    expect((await call('settings/bank-change', { ...base, iban: 'SA4680000000608010164417' })).json.error).toBe('sameAccount')
    expect((await call('settings/bank-change', { ...base, letter: null })).json.error).toBe('letterRequired')
    expect((await call('settings/bank-change', { ...base, letter: { ...LETTER, type: 'text/plain' } })).json.error).toBe('letterType')
    const wrong = code === '000000' ? '111111' : '000000'
    const w = await call('settings/bank-change', { ...base, otp: wrong })
    expect(w).toMatchObject({ status: 422, json: { error: 'otpWrong', triesLeft: 4 } })
    const ok = await call('settings/bank-change', base)
    expect(ok.json.change).toMatchObject({ status: 'pending', last4: '9012', dueAt: '2026-12-14T10:40:00+03:00', appliesFromWeek: '2026-12-20' })
    expect(ok.json.change.iban).toBeUndefined()
    expect((await call('settings/bank-change', { step: 'send-code' })).json.error).toBe('pendingExists')
    let page = await SET.bankPage(await sessionAs('admin'))
    expect(page.bank.last4).toBe('4417')
    expect(page.change.status).toBe('pending')
    expect(page.currentPayday).toBe('2026-12-20')
    expect(JSON.stringify(page)).not.toContain('SA3510000000123456789012')
    // the transfer of this week (opens before verification) still goes to ••4417 after it
    const v = await call('settings/bank-verify', { outcome: 'verified' })
    expect(v.json).toMatchObject({ outcome: 'verified', fromWeek: '2026-12-20' })
    page = await SET.bankPage(await sessionAs('admin'))
    expect(page.bank.last4).toBe('9012')
    expect((await call('finance/transfer-step', { week: '2026-12-13', step: 'close' })).json.transfer.bank.last4).toBe('4417')
    expect((await readCollection('notifications')).some((n) => n.kind === 'bank-change')).toBe(true)
  })
  it('5 wrong codes lock it (429 tooManyTries); an expired code → 410 otpExpired', async () => {
    const code = (await call('settings/bank-change', { step: 'send-code' })).json.demoCode
    const base = { step: 'submit', iban: IBAN_OK, holder: 'Taiba', letter: LETTER }
    const wrong = code === '000000' ? '111111' : '000000'
    for (let i = 0; i < 4; i++) expect((await call('settings/bank-change', { ...base, otp: wrong })).json.error).toBe('otpWrong')
    expect((await call('settings/bank-change', { ...base, otp: wrong })).json).toMatchObject({ error: 'otpLocked', lockedFor: 15 })
    expect((await call('settings/bank-change', { ...base, otp: code })).json.error).toBe('otpLocked')
    // M1: a new code can't reset the tries while the 15-min lock runs
    expect((await call('settings/bank-change', { step: 'send-code' })).status).toBe(429)
    await updateCollection('org', (o) => ({ ...o, bankOtp: { ...o.bankOtp, lockedUntilMs: Date.now() - 1, sentAtMs: Date.now() - 16 * 60000 } }))
    await call('settings/bank-change', { step: 'send-code' })
    await updateCollection('org', (o) => ({ ...o, bankOtp: { ...o.bankOtp, sentAtMs: Date.now() - 11 * 60000 } }))
    const org = await readCollection('org')
    expect((await call('settings/bank-change', { ...base, otp: org.bankOtp.code })).json.error).toBe('otpExpired')
  })
  it('payment methods: bank transfer locked; one online method stays on', async () => {
    expect((await call('settings/payment-method', { method: 'bankTransfer', on: true })).json.error).toBe('methodLocked')
    for (const m of ['mada', 'cards', 'applePay']) expect((await call('settings/payment-method', { method: m, on: false })).status).toBe(200)
    expect((await call('settings/payment-method', { method: 'tamara', on: false })).json.error).toBe('lastMethod')
  })
})

describe('users (§7.3, Q9, Q33)', () => {
  it('invite validation, expiry, resend +7 days, accept (dev)', async () => {
    const inv = { name: { ar: 'ريم', en: 'Reem' }, sex: 'f', mobile: '0551110000', email: 'reem@taiba.sa', role: 'receptionist', branchIds: ['aziziyah'] }
    expect((await call('settings/invite', { ...inv, mobile: '12345' })).json.error).toBe('mobileInvalid')
    expect((await call('settings/invite', { ...inv, email: 'sarah@taiba.sa' })).json.error).toBe('emailTaken')
    expect((await call('settings/invite', { ...inv, role: 'boss' })).json.error).toBe('roleRequired')
    expect((await call('settings/invite', { ...inv, branchIds: [] })).json.error).toBe('branchRequired')
    expect((await call('settings/invite', { ...inv, name: { ar: '', en: 'x' } })).json.error).toBe('nameRequired')
    const u = (await call('settings/invite', inv)).json.user
    expect(u).toMatchObject({ status: 'invited', daysLeft: 7 })
    expect((await row('users', u.id)).inviteExpiresAt).toBe('2026-12-20T10:40:00+03:00')
    // Hind expired → resend
    await updateCollection('users', (us) => us.map((x) => (x.id === 'u-hind' ? { ...x, inviteExpiresAt: '2026-12-12T09:00:00+03:00' } : x)))
    expect((await call('settings/invite-accept', { id: 'u-hind' })).json.error).toBe('inviteExpired')
    const re = await call('settings/resend-invite', { id: 'u-hind' })
    expect(re.json.user).toMatchObject({ status: 'invited', daysLeft: 7 })
    expect((await call('settings/invite-accept', { id: 'u-hind' })).json.user.status).toBe('active')
    expect((await call('settings/resend-invite', { id: 'u-hind' })).json.error).toBe('notInvited')
  })
  it('can’t pause yourself or the last admin; pause / resume; the owner is never paused or demoted', async () => {
    expect((await call('settings/user-pause', { id: 'u-sarah' })).json.error).toBe('self')
    expect((await call('settings/user-update', { id: 'u-sarah', role: 'doctor' })).json.error).toBe('self')
    expect((await call('settings/user-pause', { id: 'u-noura' })).json.user.status).toBe('paused')
    expect((await call('settings/user-pause', { id: 'u-noura' })).json.error).toBe('alreadyPaused')
    expect((await call('settings/user-resume', { id: 'u-noura' })).json.user.status).toBe('active')
    expect((await call('settings/user-resume', { id: 'u-noura' })).json.error).toBe('notPaused')
    // m5: Sarah is the org owner — another all-branch admin (Turki made one) can't pause, demote or re-scope her
    await updateCollection('users', (us) => us.map((x) => (x.id === 'u-turki' ? { ...x, branchIds: 'all' } : x)))
    await as('u-turki')
    const o = { role: null }
    expect((await call('settings/user-pause', { id: 'u-sarah' }, o))).toMatchObject({ status: 409, json: { error: 'owner' } })
    expect((await call('settings/user-update', { id: 'u-sarah', role: 'field' }, o)).json.error).toBe('owner')
    expect((await call('settings/user-update', { id: 'u-sarah', branchIds: ['aziziyah'] }, o)).json.error).toBe('owner')
    expect((await call('settings/user-update', { id: 'u-sarah', title: { ar: 'المالكة', en: 'Owner' } }, o)).status).toBe(200)
    // Turki (non-owner org admin) can be paused by the owner; then the owner is the last admin
    await as('u-sarah')
    expect((await call('settings/user-pause', { id: 'u-turki' }, o)).json.user.status).toBe('paused')
    expect((await call('settings/user-update', { id: 'u-sarah', branchIds: ['naseem'] }, o)).json.error).toBe('self')
  })
  it('the last admin can’t lose all branches', async () => {
    // Sarah + Turki (both all-branch): demoting Turki is fine, Sarah stays
    await updateCollection('users', (us) => us.map((x) => (x.id === 'u-turki' ? { ...x, branchIds: 'all' } : x)))
    expect((await call('settings/user-update', { id: 'u-turki', branchIds: ['naseem'] })).status).toBe(200)
    // Sarah alone again; a pause of the owner from a branch admin is refused
    await as('u-amal')
    expect((await call('settings/user-pause', { id: 'u-sarah' }, { role: null })).status).toBe(409)
  })
})

describe('permissions (Q4)', () => {
  it('a saved cell changes access on the next request; admin column locked', async () => {
    expect((await call('settings/permissions-save', { values: { 'contract-bank': { admin: 'none' } } })).status).toBe(400)
    const r = await call('settings/permissions-save', { values: { 'contract-bank': { accountant: 'none' } } })
    expect(r.json.changed).toBe(1)
    await sessionAs('accountant')
    expect(access('accountant', 'contract-bank')).toBe('none')
    expect((await call('settings/permissions-save', { values: { 'contract-bank': { accountant: 'view' } } })).json.changed).toBe(1)
    await sessionAs('accountant')
    expect(access('accountant', 'contract-bank')).toBe('read')
  })
})

describe('preferences + channels (§7.5, Q24, Q27)', () => {
  it('own switch saves; locked 409; facility needs the org admin; quiet hours rule', async () => {
    expect((await call('settings/notification-prefs', { scope: 'mine', event: 'newReview', channel: 'email', on: true }, { role: 'doctor' })).status).toBe(200)
    expect((await row('users', 'u-khalid')).notificationPrefs.events.newReview.email).toBe(true)
    expect((await call('settings/notification-prefs', { scope: 'mine', event: 'newNabdiBooking', channel: 'sms', on: false })).json.error).toBe('locked')
    expect((await call('settings/notification-prefs', { scope: 'facility', event: 'newReview', channel: 'email', on: true }, { role: 'doctor' })).json.error).toBe('orgOnly')
    expect((await call('settings/quiet-hours', { scope: 'mine', on: true, from: '22:00', to: '22:00' })).json.error).toBe('sameTime')
    expect((await call('settings/quiet-hours', { scope: 'mine', on: true, from: '22:10', to: '06:00' })).json.error).toBe('timeInvalid')
    expect((await call('settings/quiet-hours', { scope: 'facility', on: true, from: '22:00', to: '06:00' })).json.quiet).toEqual({ on: true, from: '22:00', to: '06:00' })
    const p = await SET.prefsPage(await sessionAs('admin'), { scope: 'facility' })
    expect(p.quiet.from).toBe('22:00')
  })
  it('channel card = every branch; a branch keeps one channel', async () => {
    const all = await call('settings/channel', { channel: 'online', on: false })
    expect(all.json.branches.every((b) => b.channelsOff.includes('online'))).toBe(true)
    await call('settings/channel', { channel: 'walkin', on: false, branchId: 'naseem' })
    expect((await call('settings/channel', { channel: 'nabdi', on: false, branchId: 'naseem' })).json.error).toBe('lastChannel')
    expect((await call('settings/channel', { channel: 'online', on: false }, { role: 'receptionist' })).status).toBe(403)
    const page = await SET.channelsPage(await sessionAs('admin'))
    expect(page.cards.find((c) => c.key === 'online').on).toBe(false)
  })
})

describe('facility, branches, clinics', () => {
  it('facility validation + lastEdit; new branch pending licence → verify; duplicate name', async () => {
    expect((await call('settings/facility-save', { vat: '123' })).json.error).toBe('vatInvalid')
    expect((await call('settings/facility-save', { cr: '12' })).json.error).toBe('crInvalid')
    expect((await call('settings/facility-save', { about: { ar: 'x'.repeat(601), en: '' } })).json.error).toBe('aboutTooLong')
    const f = await call('settings/facility-save', { email: 'info@taiba.sa', typeKey: 'medical-complex' })
    expect(f.json.lastEdit.at).toBe('2026-12-13T10:40:00+03:00')
    const b = { name: { ar: 'فرع الملقا', en: 'Al Malqa branch' }, cityKey: 'riyadh', district: { ar: 'الملقا', en: 'Al Malqa' }, phone: '0112223333', licence: '1448-ryd-20999', modules: { homeCare: false, services: true } }
    const nb = await call('settings/branch-save', b)
    expect(nb.json.branch).toMatchObject({ status: 'pending-licence', phone: '011 222 3333', licence: '1448-RYD-20999', modulesOff: ['home-care'] })
    expect((await call('settings/branch-save', b)).json.error).toBe('duplicate')
    expect((await call('settings/branch-save', { ...b, name: { ar: 'س', en: 'S' }, phone: '0551234567' })).json.error).toBe('phoneInvalid')
    expect((await call('settings/branch-verify', { id: nb.json.branch.id })).json.branch.status).toBe('active')
  })
  it('clinic: specialty required; doctors move; Nabdi switch needs a live service', async () => {
    expect((await call('settings/clinic-save', { branchId: 'aziziyah', specialtyCode: 'NOPE' })).json.error).toBe('specialtyRequired')
    const c = await call('settings/clinic-save', { branchId: 'aziziyah', specialtyCode: 'MED-ORTHO', name: { ar: 'عيادة العظام 2', en: 'Ortho 2' }, doctorIds: ['u-majed'] })
    expect(c.json.clinic).toMatchObject({ doctors: 1, specialtyCode: 'MED-ORTHO' })
    expect((await row('users', 'u-majed')).clinicId).toBe(c.json.clinic.id)
    expect((await row('clinics', 'cl-az-int')).doctors).toBe(1)
    expect((await call('settings/clinic-visibility', { id: c.json.clinic.id, on: true })).json.error).toBe('noLiveService')
    expect((await call('settings/clinic-visibility', { id: 'cl-az-int', on: false })).json.clinic.onNabdi).toBe(false)
    const page = await SET.clinicsPage(await sessionAs('admin'), { branch: 'aziziyah', status: 'hidden' })
    expect(page.rows.map((r) => r.id)).toContain('cl-az-int')
  })
})

describe('notifications (Q17, Q40–Q42) + help', () => {
  it('page: 5 unread for Sarah, grouped; mark one, then all', async () => {
    const s = await sessionAs('admin')
    const p = await NOTE.notificationsPage(s)
    expect(p).toMatchObject({ unread: 5, total: 10 })
    expect(p.groups.map((g) => g.key)).toEqual(['today', 'yesterday', 'earlier'])
    const settle = p.groups[0].rows.find((r) => r.kind === 'settlement-sent')
    expect(settle.data).toMatchObject({ amountHalalas: 3412238, last4: '4417' })
    expect(s.counts.notifications).toBe(5)
    expect((await call('notifications/read', { ids: ['NT-0001'] })).json).toEqual({ ok: true, marked: 1, unread: 4 })
    expect((await call('notifications/read', { all: true })).json).toEqual({ ok: true, marked: 4, unread: 0 })
    expect((await call('notifications/read', {})).status).toBe(400)
  })
  it('«مو أنا» ends the session event, alerts the org admins; only once; not another user’s row', async () => {
    expect((await call('notifications/not-me', { id: 'NT-0008' }, { role: 'accountant' })).json.error).toBe('notYours')
    const r = await call('notifications/not-me', { id: 'NT-0008' })
    expect(r.json).toMatchObject({ event: { id: 'SE-0001' }, notified: 1 })
    expect((await row('securityEvents', 'SE-0001')).endedAt).toBeTruthy()
    expect((await row('users', 'u-sarah')).devices.map((d) => d.id)).toEqual(['dev-1'])
    expect((await call('notifications/not-me', { id: 'NT-0008' })).json.error).toBe('alreadyEnded')
    const p = await NOTE.notificationsPage(await sessionAs('admin'))
    const row8 = p.groups.flatMap((g) => g.rows).find((x) => x.id === 'NT-0008')
    expect(row8.action).toMatchObject({ key: 'notMe', disabled: true })
  })
  it('settlement sent writes a notification and outbox per recipient prefs', async () => {
    for (const step of ['close', 'check', 'send']) await call('finance/transfer-step', { week: '2026-12-13', step })
    const n = (await readCollection('notifications')).find((x) => x.kind === 'settlement-sent' && x.ref === '2026-12-13')
    expect(n).toBeTruthy()
    const out = (await readCollection('outbox')).filter((o) => o.kind === 'notification' && o.ref === n.id)
    expect(out.map((o) => o.to.userId)).toEqual(expect.arrayContaining(['u-sarah', 'u-abdulaziz']))
  })
  it('help: ticket numbering + rules, one vote per article, tours by role', async () => {
    const t = { topic: 'finance', branchId: 'aziziyah', text: 'التسوية ناقصة جلسة يوم الاثنين' }
    expect((await call('help/ticket', { ...t, text: 'قصير' })).json.error).toBe('tooShort')
    expect((await call('help/ticket', { ...t, text: 'جوال المريض 0551234567 لو سمحتوا' })).json.error).toBe('personalData')
    expect((await call('help/ticket', { ...t, branchId: 'mars' })).json.error).toBe('branchRequired')
    expect((await call('help/ticket', { ...t, image: { name: 'a.gif', size: 10, type: 'image/gif' } })).json.error).toBe('imageType')
    expect((await call('help/ticket', t)).json.ticket).toMatchObject({ id: 'NB-T-30455', status: 'in-review' })
    expect((await call('help/ticket', t)).json.ticket.id).toBe('NB-T-30456')
    const mine = await HELP.ticketsFor(await sessionAs('receptionist'))
    expect(mine).toEqual([])
    expect((await HELP.ticketsFor(await sessionAs('admin')))[0].id).toBe('NB-T-30456')
    expect((await call('help/feedback', { articleId: 'settlement', helpful: true })).status).toBe(200)
    expect((await call('help/feedback', { articleId: 'settlement', helpful: false })).json.error).toBe('alreadyVoted')
    expect((await call('help/tour-start', { tour: 'dispatch' }, { role: 'field' })).status).toBe(403)
    expect((await call('help/tour-start', { tour: 'firstDay' }, { role: 'field' })).json.tour).toBe('firstDay')
    const page = await HELP.helpPage(await sessionAs('admin'))
    expect(page.feedback.settlement).toBe('yes')
    expect(page.faq).toHaveLength(5)
    expect((await HELP.searchArticles('كيف أغيّر سعر خدمة'))[0].id).toBe('price-review')
  })
})
