// Wave 6 review, SERVER fixes (docs/WAVE6_REVIEW.md): B1, M1–M4 and the server minors m1–m5.
// Same harness as wave6-routes.test.js: scratch store (PP_DATA_DIR), mocked Next request APIs, role from the mocked
// `pp_as` cookie (admin → u-sarah, accountant → u-abdulaziz, receptionist → u-noura, coordinator → u-faisal-h,
// field → u-mona). role null → no cookie → settings.currentUserId (branch admins, paused / invited users).
import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const env = vi.hoisted(() => ({ role: 'admin' }))
process.env.PP_DATA_DIR = mkdtempSync(path.join(os.tmpdir(), 'pp-w6r-'))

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
const HC = await import('@/lib/server/homecare')
const { setAccessOverrides } = await import('@/lib/domain/roles')
const { otpState, previousOnVerify, payoutBankFor, manageError, closingModulesOf } = await import('@/lib/domain/settings')

const MODULES = {
  settings: ['branch-save', 'clinic-save', 'clinic-visibility', 'invite', 'user-update', 'user-pause', 'user-resume', 'resend-invite', 'permissions-save', 'bank-change', 'bank-verify'],
  help: ['ticket'],
  'home-care': ['assign', 'cancel-visit', 'new-plan', 'add-session'],
  finance: ['transfer-step'],
}
const routes = {}
for (const [m, names] of Object.entries(MODULES)) for (const n of names) routes[`${m}/${n}`] = (await import(`@/app/api/actions/${m}/${n}/route.js`)).POST
const HOST = 'localhost:3400'
async function call(name, body, { role = 'admin' } = {}) {
  env.role = role
  const req = new Request(`http://${HOST}/api/actions/${name}`, { method: 'POST', headers: { 'content-type': 'application/json', host: HOST }, body: JSON.stringify(body) })
  const res = await routes[name](req)
  return { status: res.status, json: await res.json() }
}
const row = async (c, id) => (await readCollection(c)).find((r) => r.id === id)
async function sessionAs(role) {
  env.role = role
  return getSession()
}
async function as(userId) {
  env.role = null
  await updateCollection('settings', (st) => ({ ...st, currentUserId: userId }))
  return getSession()
}
const ids = (page) => page.groups.flatMap((g) => g.rows).map((r) => r.id)
const IBAN_B = 'SA35 1000 0000 1234 5678 9012'
const IBAN_C = 'SA4410000000999988887777'
const LETTER = { name: 'letter.pdf', size: 120000, type: 'application/pdf' }
const HOLDER = { ar: 'شركة طيبة', en: 'Taiba Co.' }
/** Make the last code look `sec` seconds old (the OTP windows run on real time). */
const ageOtp = (sec) => updateCollection('org', (o) => ({ ...o, bankOtp: { ...o.bankOtp, sentAtMs: Date.now() - sec * 1000 } }))

beforeEach(async () => {
  setAccessOverrides(null)
  await resetStore()
})
afterAll(async () => {
  await resetStore()
  rmSync(process.env.PP_DATA_DIR, { recursive: true, force: true })
})

describe('B1: only an all-branch admin hands out the admin role / all branches; the owner is untouchable', () => {
  it('the review flow: an accountant with «المستخدمون والصلاحيات» can’t mint an admin, nor pause / demote the owner', async () => {
    expect((await call('settings/permissions-save', { values: { 'users-permissions': { accountant: 'can' } } })).status).toBe(200)
    const a = { role: 'accountant' }
    expect(await call('settings/user-update', { id: 'u-turki', role: 'admin', branchIds: 'all' }, a)).toMatchObject({ status: 403, json: { error: 'adminRoleOnly' } })
    expect((await call('settings/user-update', { id: 'u-noura', role: 'admin' }, a)).json.error).toBe('adminRoleOnly')
    expect((await call('settings/user-update', { id: 'u-noura', branchIds: 'all' }, a)).json.error).toBe('orgAdminOnly')
    expect(await call('settings/user-pause', { id: 'u-sarah' }, a)).toMatchObject({ status: 409, json: { error: 'owner' } })
    expect((await call('settings/user-update', { id: 'u-sarah', role: 'field', branchIds: ['aziziyah'] }, a)).json.error).toBe('owner')
    expect((await call('settings/user-pause', { id: 'u-turki' }, a)).json.error).toBe('adminRoleOnly')
    const inv = { name: { ar: 'ريم', en: 'Reem' }, sex: 'f', mobile: '0551110000', email: 'reem@taiba.sa' }
    expect((await call('settings/invite', { ...inv, role: 'admin', branchIds: 'all' }, a)).json.error).toBe('adminRoleOnly')
    expect((await call('settings/invite', { ...inv, role: 'receptionist', branchIds: 'all' }, a)).json.error).toBe('orgAdminOnly')
    // what stays allowed: non-admin users inside their branches
    expect((await call('settings/invite', { ...inv, role: 'receptionist', branchIds: ['aziziyah'] }, a)).json.user.status).toBe('invited')
    expect((await call('settings/user-pause', { id: 'u-noura' }, a)).json.user.status).toBe('paused')
    expect((await row('users', 'u-turki')).role).toBe('admin')
    expect((await row('users', 'u-turki')).branchIds).toEqual(['naseem'])
    expect((await row('users', 'u-sarah')).status).toBe('active')
    // the table says the same (role list without admin; no controls on admins / the owner)
    const acc = await sessionAs('accountant')
    const page = await SET.usersPage(acc)
    expect(page.roles.map((r) => r.key)).not.toContain('admin')
    const rows = [...page.rows]
    for (let p = 2; p <= page.pages; p++) rows.push(...(await SET.usersPage(acc, { page: p })).rows)
    const can = (id) => rows.find((r) => r.id === id)?.can
    expect(can('u-sarah')).toMatchObject({ edit: false, pause: false })
    expect(can('u-turki')).toMatchObject({ edit: false, pause: false })
    expect(can('u-khalid')).toMatchObject({ edit: true, pause: true })
  })
  it('a branch admin gives admin on their own branch only; an org admin can do it all, except to the owner', async () => {
    await as('u-turki')
    const o = { role: null }
    const inv = { name: { ar: 'ريم', en: 'Reem' }, sex: 'f', mobile: '0551110000', email: 'reem@taiba.sa', role: 'admin' }
    expect((await call('settings/invite', { ...inv, branchIds: ['naseem'] }, o)).json.user.role).toBe('admin')
    expect((await call('settings/invite', { ...inv, email: 'x@taiba.sa', branchIds: 'all' }, o)).json.error).toBe('branchNotYours')
    expect((await call('settings/user-pause', { id: 'u-sarah' }, o)).json.error).toBe('owner')
    expect((await call('settings/user-pause', { id: 'u-abdulaziz' }, o)).json.error).toBe('forbidden')
    // Sarah (org admin) promotes Turki to org admin; Turki then still can't touch the owner
    await as('u-sarah')
    expect((await call('settings/user-update', { id: 'u-turki', branchIds: 'all' }, o)).json.user.branchIds).toBe('all')
    await as('u-turki')
    expect((await call('settings/user-update', { id: 'u-sarah', role: 'doctor' }, o)).json.error).toBe('owner')
    // a branch admin can't manage an all-branch admin
    await updateCollection('users', (us) => us.map((u) => (u.id === 'u-amal' ? { ...u, branchIds: ['sharaie', 'naseem'] } : u)))
    await as('u-amal')
    expect((await call('settings/user-pause', { id: 'u-turki' }, o)).json.error).toBe('orgAdminOnly')
  })
  it('manageError (pure): order owner → adminRoleOnly → orgAdminOnly → forbidden; resume of the owner allowed', () => {
    const sarah = { id: 'u-sarah', role: 'admin', branchIds: 'all' }
    const acc = { id: 'u-a', role: 'accountant', branchIds: 'all' }
    const turki = { id: 'u-t', role: 'admin', branchIds: ['naseem'] }
    const noura = { id: 'u-n', role: 'receptionist', branchIds: ['aziziyah'] }
    expect(manageError({ actor: acc, actorRole: 'accountant', target: sarah, ownerId: 'u-sarah' })).toBe('owner')
    expect(manageError({ actor: sarah, actorRole: 'admin', target: sarah, ownerId: 'u-sarah', change: false })).toBe(null)
    expect(manageError({ actor: acc, actorRole: 'accountant', target: turki, ownerId: 'u-sarah' })).toBe('adminRoleOnly')
    expect(manageError({ actor: turki, actorRole: 'admin', target: { ...acc, role: 'admin' }, ownerId: 'u-sarah' })).toBe('orgAdminOnly')
    expect(manageError({ actor: turki, actorRole: 'admin', target: noura, ownerId: 'u-sarah' })).toBe('forbidden')
    expect(manageError({ actor: acc, actorRole: 'accountant', target: noura, ownerId: 'u-sarah' })).toBe(null)
  })
  it('every new error key has AR + EN copy (Saudi tone, no «تم»)', () => {
    const ar = JSON.parse(readFileSync('messages/ar/settings.json', 'utf8')).errors
    const en = JSON.parse(readFileSync('messages/en/settings.json', 'utf8')).errors
    for (const k of ['owner', 'adminRoleOnly', 'orgAdminOnly', 'otpLocked', 'tooManyCodes']) {
      expect(ar[k], k).toBeTruthy()
      expect(en[k], k).toBeTruthy()
      expect(ar[k]).not.toMatch(/(^|\s)تم(\s|$)/)
    }
    expect(ar.owner).toBe('ما تقدر تعدّل على مالك الحساب')
    expect(ar.otpLocked).toBe('وقّفنا المحاولات ربع ساعة، جرّب بعدها')
    const hcAr = JSON.parse(readFileSync('messages/ar/homeCare.json', 'utf8'))
    const hcEn = JSON.parse(readFileSync('messages/en/homeCare.json', 'utf8'))
    expect(hcAr.closingTip).toBe('الرعاية المنزلية مقفلة بهالفرع، الزيارات المفتوحة بس تكمل')
    expect(hcEn.closingTip).toBe('Home care is closed at this branch. Open visits will still finish.') // v1.1 #10 Figma 79:5734
  })
})

describe('M1: the OTP can’t be reset by asking again', () => {
  it('send-code keeps a live code (no new SMS); 60 s applies to send-code too; 5 wrong → locked 15 min', async () => {
    const first = await call('settings/bank-change', { step: 'send-code' })
    const again = await call('settings/bank-change', { step: 'send-code' })
    expect(again.json.demoCode).toBe(first.json.demoCode)
    expect((await readCollection('outbox')).filter((x) => x.kind === 'bank-otp')).toHaveLength(1)
    expect((await call('settings/bank-change', { step: 'resend' })).json.error).toBe('resendTooSoon')
    const base = { step: 'submit', iban: IBAN_B, holder: HOLDER, letter: LETTER }
    const wrong = first.json.demoCode === '000000' ? '111111' : '000000'
    for (let i = 0; i < 4; i++) expect((await call('settings/bank-change', { ...base, otp: wrong })).json.error).toBe('otpWrong')
    // reopening the dialog doesn't give fresh tries
    expect((await call('settings/bank-change', { step: 'send-code' })).json.otp.triesLeft).toBe(1)
    expect(await call('settings/bank-change', { ...base, otp: wrong })).toMatchObject({ status: 429, json: { error: 'otpLocked', lockedFor: 15 } })
    await ageOtp(120)
    for (const step of ['send-code', 'resend']) expect((await call('settings/bank-change', { step })).json.error).toBe('otpLocked')
    expect((await call('settings/bank-change', { ...base, otp: first.json.demoCode })).json.error).toBe('otpLocked')
    expect((await readCollection('outbox')).filter((x) => x.kind === 'bank-otp')).toHaveLength(1)
    const org = await readCollection('org')
    expect(org.bankOtp.code).toBeNull()
    expect((await SET.bankPage(await sessionAs('admin'))).otp).toMatchObject({ state: 'locked', lockedFor: 15 })
    // after the 15 minutes a new round starts
    await updateCollection('org', (o) => ({ ...o, bankOtp: { ...o.bankOtp, lockedUntilMs: Date.now() - 1 } }))
    const fresh = await call('settings/bank-change', { step: 'send-code' })
    expect(fresh.json.otp).toMatchObject({ state: 'live', triesLeft: 5 })
    expect((await call('settings/bank-change', { ...base, otp: fresh.json.demoCode })).json.change.status).toBe('pending')
  })
  it('at most 5 codes per round: the 6th request locks it (429 tooManyCodes)', async () => {
    expect((await call('settings/bank-change', { step: 'send-code' })).status).toBe(200)
    for (let i = 2; i <= 5; i++) {
      await ageOtp(61)
      expect((await call('settings/bank-change', { step: 'resend' })).json.otp.state).toBe('live')
    }
    await ageOtp(61)
    expect(await call('settings/bank-change', { step: 'resend' })).toMatchObject({ status: 429, json: { error: 'tooManyCodes', lockedFor: 15 } })
    expect((await call('settings/bank-change', { step: 'send-code' })).json.error).toBe('otpLocked')
    expect((await readCollection('outbox')).filter((x) => x.kind === 'bank-otp')).toHaveLength(5)
  })
  it('otpState reads the lock from real time', () => {
    const now = 1_000_000
    expect(otpState({ code: null, lockedUntilMs: now + 60000 }, 0, now)).toMatchObject({ state: 'locked', lockedFor: 1 })
    expect(otpState({ code: null, lockedUntilMs: now - 1 }, 0, now).state).toBe('none')
  })
})

describe('M2: clinic ids are unique', () => {
  it('two new branches get different clinic ids; an edit changes one clinic only', async () => {
    const b = (ar, en, lic) => ({ name: { ar, en }, cityKey: 'riyadh', phone: '0112223333', licence: lic, modules: { homeCare: true, services: true } })
    const a = (await call('settings/branch-save', b('فرع أ', 'Branch A', '1448-RYD-20901'))).json.branch.id
    const c = (await call('settings/branch-save', b('فرع ب', 'Branch B', '1448-RYD-20902'))).json.branch.id
    const one = (await call('settings/clinic-save', { branchId: a, specialtyCode: 'DERM' })).json.clinic
    const two = (await call('settings/clinic-save', { branchId: c, specialtyCode: 'DERM' })).json.clinic
    expect(one.id).not.toBe(two.id)
    expect(one.id).toBe(`cl-${a}-derm-1`)
    expect((await call('settings/clinic-visibility', { id: one.id, on: false })).status).toBe(200)
    expect((await row('clinics', two.id)).onNabdi).toBe(true)
    const all = (await readCollection('clinics')).map((x) => x.id)
    expect(new Set(all).size).toBe(all.length)
  })
})

describe('M3: Home care off with open visits = «closing down»', () => {
  const offAziziyah = async () => {
    const az = await row('branches', 'aziziyah')
    return call('settings/branch-save', { id: 'aziziyah', name: az.name, cityKey: az.cityKey, district: az.district, phone: az.phone, licence: az.licence, modules: { homeCare: false, services: true } })
  }
  it('pages load for coordinator / field / admin; creates refused and marked; finishing + assigning work; hides once nothing is open', async () => {
    await offAziziyah()
    for (const role of ['coordinator', 'field', 'admin']) {
      const s = await sessionAs(role)
      expect(s.hiddenModules, role).not.toContain('home-care')
      expect(s.closingModules, role).toEqual(['home-care'])
    }
    // v1.1 #10: the closing branch with its open items (same count as the Branch sheet) for the Home care alert
    const sheet = (await SET.branchesPage(await sessionAs('admin'))).rows.find((b) => b.id === 'aziziyah')
    const closing = (await sessionAs('admin')).closingBranches['home-care']
    expect(closing).toEqual([{ id: 'aziziyah', name: expect.objectContaining({ ar: expect.any(String) }), openVisits: sheet.openVisits }])
    expect(closing[0].openVisits).toBeGreaterThan(0)
    const coord = await sessionAs('coordinator')
    expect((await HC.visitDetail(coord, 'NB-HV-4821')).visit.id).toBe('NB-HV-4821')
    expect((await HC.visitsPage(coord, { range: 'all' })).total).toBeGreaterThan(0)
    const today = await HC.homeCareToday(coord)
    expect(today.awaiting.every((v) => v.closing)).toBe(true)
    expect(today.canAutoAssign).toBe(true) // v1.1 decision 5: a closing branch keeps assigning
    const admin = await sessionAs('admin')
    const plan = (await HC.plansFor(admin, {})).rows.find((p) => p.status === 'active')
    expect((await HC.planDetail(admin, plan.id)).reasons.addSession).toBe('closing')
    expect((await HC.practitionerSheet(admin, 'pr-nawaf')).reasons.assign).not.toBe('closing')
    // v1.1 decision 5: assigning an open visit still works (Figma 2046:11104 «عيّنها» enabled)
    const assigned = await call('home-care/assign', { id: 'NB-HV-4825', practitionerId: 'pr-nawaf' }, { role: 'coordinator' })
    expect(assigned.status).toBe(200)
    expect(assigned.json.visit.status).toBe('assigned')
    // creates: refused server-side
    expect((await call('home-care/add-session', { id: plan.id, date: '2026-12-30', time: '10:00' })).status).toBe(403)
    // finishing: cancel works
    expect((await call('home-care/cancel-visit', { id: 'NB-HV-4825' }, { role: 'coordinator' })).json.visit.status).toBe('cancelled')
    // the late-visit row stays while its visit is open
    expect(ids(await NOTE.notificationsPage(await sessionAs('admin')))).toContain('NT-0002')
    expect(ids(await NOTE.notificationsPage(await sessionAs('coordinator')))).toContain('NT-0002')
    // everything finishes → the module hides again (and the row with it)
    await updateCollection('visits', (vs) => vs.map((v) => (v.branchId === 'aziziyah' && ['awaiting-assignment', 'assigned', 'awaiting-patient', 'on-the-way', 'in-session'].includes(v.status) ? { ...v, status: 'done' } : v)))
    await updateCollection('carePlans', (ps) => ps.map((p) => (p.branchId === 'aziziyah' ? { ...p, status: 'done' } : p)))
    const after = await sessionAs('admin')
    expect(after.hiddenModules).toContain('home-care')
    expect(after.closingModules).toEqual([])
    expect(after.closingBranches).toEqual({})
    expect(ids(await NOTE.notificationsPage(after))).not.toContain('NT-0002')
  })
  it('closingModulesOf (pure)', () => {
    const b = { id: 'x', modulesOff: ['home-care'] }
    expect(closingModulesOf(b, [{ branchId: 'x', status: 'assigned' }], [])).toEqual(['home-care'])
    expect(closingModulesOf(b, [{ branchId: 'x', status: 'done' }], [{ branchId: 'x', status: 'paused' }])).toEqual(['home-care'])
    expect(closingModulesOf(b, [{ branchId: 'x', status: 'done' }], [{ branchId: 'x', status: 'done' }])).toEqual([])
    expect(closingModulesOf({ id: 'x', modulesOff: [] }, [{ branchId: 'x', status: 'assigned' }], [])).toEqual([])
  })
})

describe('M4: notifications follow each user’s scope', () => {
  it('field: own visits only; coordinator: their branches; branch admin: no org-wide money; all-branch admin / accountant: yes', async () => {
    const field = ids(await NOTE.notificationsPage(await sessionAs('field')))
    expect(field).not.toContain('NT-0002') // Nawaf's visit, not Mona's
    await updateCollection('visits', (vs) => vs.map((v) => (v.id === 'NB-HV-4821' ? { ...v, practitionerId: 'pr-mona' } : v)))
    expect(ids(await NOTE.notificationsPage(await sessionAs('field')))).toContain('NT-0002')
    expect(ids(await NOTE.notificationsPage(await sessionAs('coordinator')))).toContain('NT-0002')
    const turki = ids(await NOTE.notificationsPage(await as('u-turki')))
    expect(turki).not.toContain('NT-0004')
    expect(turki).toContain('NT-0009') // the Naseem invite is his branch
    expect(turki).not.toContain('NT-0002')
    expect(ids(await NOTE.notificationsPage(await as('u-sarah')))).toContain('NT-0004')
    expect(ids(await NOTE.notificationsPage(await sessionAs('accountant')))).toContain('NT-0004')
    expect(ids(await NOTE.notificationsPage(await sessionAs('receptionist')))).not.toContain('NT-0004')
    // the badge counts the same rows
    const t = await as('u-turki')
    expect(t.counts.notifications).toBe((await NOTE.notificationsPage(t, { tab: 'unread' })).unread)
  })
  it('a verified bank change reaches whole-hospital users only (row + outbox)', async () => {
    await as('u-sarah')
    const code = (await call('settings/bank-change', { step: 'send-code' }, { role: null })).json.demoCode
    await call('settings/bank-change', { step: 'submit', iban: IBAN_B, holder: HOLDER, letter: LETTER, otp: code }, { role: null })
    await call('settings/bank-verify', { outcome: 'verified' }, { role: null })
    const n = (await readCollection('notifications')).find((x) => x.kind === 'bank-change')
    const to = (await readCollection('outbox')).filter((o) => o.kind === 'notification' && o.ref === n.id).map((o) => o.to.userId)
    expect(to).not.toContain('u-turki')
    expect(ids(await NOTE.notificationsPage(await as('u-turki')))).not.toContain(n.id)
    expect(ids(await NOTE.notificationsPage(await as('u-sarah')))).toContain(n.id)
  })
})

describe('server minors', () => {
  it('m1: paused / invited users can’t act; ?as= skips them', async () => {
    const paused = await as('u-bandar')
    expect(paused).toMatchObject({ role: null, blocked: 'paused' })
    expect((await call('help/ticket', { topic: 'finance', branchId: 'sharaie', text: 'التسوية ناقصة جلسة يوم الاثنين' }, { role: null })).status).toBe(403)
    expect(await as('u-hind')).toMatchObject({ role: null, blocked: 'invited' })
    await as('u-sarah')
    expect((await call('settings/user-pause', { id: 'u-noura' })).status).toBe(200)
    const r = await sessionAs('receptionist')
    expect(r.user.id).not.toBe('u-noura')
    expect(r.role).toBe('receptionist')
    expect(r.blocked).toBeNull()
  })
  it('m2: an invite’s clinic must exist and be in one of its branches', async () => {
    await as('u-turki')
    const o = { role: null }
    const inv = { name: { ar: 'سامي', en: 'Sami' }, sex: 'm', mobile: '0551110001', email: 'sami@taiba.sa', role: 'doctor', branchIds: ['naseem'] }
    expect(await call('settings/invite', { ...inv, clinicId: 'cl-az-int' }, o)).toMatchObject({ status: 422, json: { error: 'invalidBody' } })
    expect((await call('settings/invite', { ...inv, clinicId: 'nope' }, o)).json.error).toBe('invalidBody')
    await as('u-sarah')
    const ok = await call('settings/invite', { ...inv, branchIds: ['aziziyah'], clinicId: 'cl-az-int' }, o)
    expect((await row('users', ok.json.user.id)).clinicId).toBe('cl-az-int')
  })
  it('m3: branch-save without modules keeps the stored ones', async () => {
    const n = await row('branches', 'naseem')
    const r = await call('settings/branch-save', { id: 'naseem', name: n.name, cityKey: n.cityKey, district: n.district, phone: n.phone, licence: n.licence })
    expect(r.json.branch.modulesOff).toEqual(['home-care'])
    const s = await row('branches', 'sharaie')
    const r2 = await call('settings/branch-save', { id: 'sharaie', name: s.name, cityKey: s.cityKey, district: s.district, phone: s.phone, licence: s.licence, modules: { services: true } })
    expect(r2.json.branch.modulesOff).toEqual(['home-care'])
  })
  it('m4: a second bank change in the same week keeps this week’s payout account', async () => {
    const change = async (iban) => {
      await updateCollection('org', (o) => ({ ...o, bankOtp: null }))
      const code = (await call('settings/bank-change', { step: 'send-code' })).json.demoCode
      expect((await call('settings/bank-change', { step: 'submit', iban, holder: HOLDER, letter: LETTER, otp: code })).json.change.status).toBe('pending')
      return call('settings/bank-verify', { outcome: 'verified' })
    }
    expect((await change(IBAN_B)).json.fromWeek).toBe('2026-12-20')
    expect((await change(IBAN_C)).json.fromWeek).toBe('2026-12-20')
    const org = await readCollection('org')
    expect(org.bank.last4).toBe('7777')
    expect(org.bankPrevious.last4).toBe('4417')
    expect(payoutBankFor(org, '2026-12-13').last4).toBe('4417')
    expect(payoutBankFor(org, '2026-12-20').last4).toBe('7777')
    expect((await call('finance/transfer-step', { week: '2026-12-13', step: 'close' })).json.transfer.bank.last4).toBe('4417')
    // pure: once the current account has started, the next change moves bankPrevious on
    expect(previousOnVerify({ bank: { last4: 'B', fromWeek: '2026-12-20' }, bankPrevious: { last4: 'A' } }, '2026-12-22T10:00:00+03:00').last4).toBe('B')
  })
})
