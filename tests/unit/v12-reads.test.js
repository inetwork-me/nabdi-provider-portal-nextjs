// v1.2 vehicle reads + actions (brief §5–§9, map §3). Same harness as wave4-routes.test.js.
import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const env = vi.hoisted(() => ({ role: 'admin' }))
process.env.PP_DATA_DIR = mkdtempSync(path.join(os.tmpdir(), 'pp-v12-'))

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
const HC = await import('@/lib/server/homecare')
const VH = await import('@/lib/server/vehicles')

async function sessionAs(role) {
  env.role = role
  return getSession()
}
beforeEach(async () => {
  await resetStore()
})
afterAll(async () => {
  await resetStore()
  rmSync(process.env.PP_DATA_DIR, { recursive: true, force: true })
})

const NAMES = ['add-vehicle', 'edit-vehicle', 'kit-check', 'out-of-service', 'back-in-service', 'reorder-route', 'change-vehicle', 'assign', 'auto-assign', 'send-tracking-link']
const routes = {}
for (const n of NAMES) routes[n] = (await import(`@/app/api/actions/home-care/${n}/route.js`)).POST
const HOST = 'localhost:3400'
async function call(name, body, { role = 'admin' } = {}) {
  env.role = role
  const req = new Request(`http://${HOST}/api/actions/home-care/${name}`, { method: 'POST', headers: { 'content-type': 'application/json', host: HOST }, body: JSON.stringify(body) })
  const res = await routes[name](req)
  return { status: res.status, json: await res.json() }
}
const visit = async (id) => (await readCollection('visits')).find((v) => v.id === id)
const outboxOf = async (kind) => (await readCollection('outbox')).filter((r) => r.kind === kind)
const covOf = async (id) => (await HC.visitsPage(await sessionAs('admin'), { range: 'today', perPage: 50 })).rows.find((r) => r.id === id)?.coverage

describe('reads (seed story, brief §5)', () => {
  it('Vehicles tab: 4 of 6 out (HC-06 = demo spare, not started), HC-05 in maintenance, 3 need attention (2 late, 1 kit), 2 documents due (HC-02 inspection first)', async () => {
    const p = await VH.vehiclesPage(await sessionAs('admin'))
    expect(p.stats).toMatchObject({ out: 4, total: 6, maintenanceCode: 'HC-05', attention: 3, late: 2, missing: 1, docsDue: 2, nearestDoc: { code: 'HC-02', key: 'inspection', date: '2026-12-29' } })
    expect(p.rows.map((r) => [r.code, r.status, r.summary.state])).toEqual([['HC-01', 'route', 'covered'], ['HC-02', 'route', 'late'], ['HC-03', 'visit', 'covered'], ['HC-04', 'route', 'missing'], ['HC-05', 'maintenance', 'empty'], ['HC-06', 'base', 'empty']])
    expect(p.rows[0].crew.map((c) => [c.id, c.drives, c.onLeave])).toEqual([['pr-mona', true, false], ['pr-hind', false, true]])
    expect((await VH.vehiclesPage(await sessionAs('admin'), { q: 'R S E' })).rows.map((r) => r.code)).toEqual(['HC-01'])
    expect((await VH.vehiclesPage(await sessionAs('admin'), { q: 'رسع' })).rows.map((r) => r.code)).toEqual(['HC-01'])
    expect((await VH.vehiclesPage(await sessionAs('admin'), { type: 'ambulance' })).rows.map((r) => r.code)).toEqual(['HC-05'])
  })
  it('4826 is missing the IV kit on HC-04; HC-01 is the fix at 2:25 PM; the HC-01 page carries the Info note', async () => {
    expect(await covOf('NB-HV-4826')).toMatchObject({ state: 'missing', missing: 'kit', vehicleCode: 'HC-04', kit: { short: { en: 'IV kit' } }, report: { time: '07:05', by: { id: 'pr-turki' } }, fix: { code: 'HC-01', eta: '14:25', practitioner: { id: 'pr-mona' }, changesPractitioner: true } })
    const d = await VH.vehicleDetail(await sessionAs('admin'), 'HC-01')
    expect(d.note).toMatchObject({ tone: 'info', kind: 'canCover', from: 'HC-04', visitId: 'NB-HV-4826', eta: '14:25' })
    expect(d.dueWarning).toMatchObject({ key: 'insurance', daysLeft: 24 })
    expect((await VH.vehicleDetail(await sessionAs('admin'), 'HC-04')).note).toMatchObject({ tone: 'warning', kind: 'missing', visitId: 'NB-HV-4826' })
  })
  it('dispatch: Coverage gaps 3 (1 kit · 2 late), 4 of 5 vehicles out, suggestions carry the vehicle + kit', async () => {
    const t = await HC.homeCareToday(await sessionAs('admin'))
    expect(t.kpis).toMatchObject({ gaps: { total: 3, missing: 1, late: 2 }, vehiclesOut: 4, vehiclesTotal: 6 })
    expect(t.awaiting.map((a) => [a.id, a.suggestion?.vehicle?.code, a.kit?.short?.en])).toEqual([['NB-HV-4823', 'HC-01', 'nursing bag'], ['NB-HV-4824', 'HC-03', 'physio kit'], ['NB-HV-4825', 'HC-02', 'sample kit and cooler']])
    expect(t.vehicles.find((v) => v.code === 'HC-04').missingKit.short.en).toBe('IV kit')
    expect(t.map.pins.filter((p) => p.kind === 'vehicle').map((p) => p.label).sort()).toEqual(['HC-01', 'HC-02', 'HC-03', 'HC-04'])
  })
  it('roles: field = own vehicle only (no tab); receptionist / doctor / accountant: nothing', async () => {
    const f = await sessionAs('field')
    expect(HC.homeCareTabsFor(f)).not.toContain('vehicles')
    expect((await VH.vehicleDetail(f, 'HC-01')).mode).toBe('field')
    expect(await VH.vehicleDetail(f, 'HC-04')).toBeNull()
    expect(await VH.ownVehicleCode(f)).toBe('HC-01')
    for (const role of ['receptionist', 'doctor', 'accountant']) {
      const s = await sessionAs(role)
      expect(HC.homeCareTabsFor(s)).not.toContain('vehicles')
      // Home care hidden for the role → redirected to the Dashboard; else no vehicle (notFound).
      expect([null, 'REDIRECT']).toContain(await VH.vehicleDetail(s, 'HC-01').catch((e) => e.message))
    }
    await expect(VH.vehiclesPage(f)).rejects.toThrow('REDIRECT')
  })
})

describe('actions (brief §9)', () => {
  it('story: flag the IV kit → 4826 missing → change to HC-01 → covered, Mona takes it, Abeer not messaged', async () => {
    await updateCollection('kitChecks', (xs) => xs.filter((c) => c.vehicleCode !== 'HC-04'))
    expect((await covOf('NB-HV-4826')).state).toBe('missing') // unchecked counts as not on board
    const pre = await call('kit-check', { code: 'HC-04', result: 'flag', items: { 'iv-kit': 'missing' }, check: true })
    expect(pre.json.affected).toMatchObject([{ visitId: 'NB-HV-4826', time: '14:30', kitId: 'iv-kit' }])
    const r = await call('kit-check', { code: 'HC-04', result: 'flag', items: { 'iv-kit': 'missing' }, note: 'المحاليل خلصت' })
    expect(r.json).toMatchObject({ ok: true, flagged: ['NB-HV-4826'], toast: 'vehicleKitFlagged' })
    expect((await readCollection('notifications')).filter((n) => n.kind === 'vehicle-kit-missing' && n.ref === 'NB-HV-4826')).toHaveLength(2)
    const c = await call('change-vehicle', { id: 'NB-HV-4826', check: true })
    expect(c.json.candidates[0]).toMatchObject({ code: 'HC-01', ok: true, practitionerId: 'pr-mona' })
    expect(c.json.candidates.find((x) => x.code === 'HC-04')).toMatchObject({ ok: false, reason: 'current' })
    expect(c.json.candidates.find((x) => x.code === 'HC-05')).toMatchObject({ ok: false, reason: 'maintenance' })
    expect((await call('change-vehicle', { id: 'NB-HV-4826', vehicleCode: 'HC-02' })).json).toMatchObject({ error: 'cantCover' })
    const m = await call('change-vehicle', { id: 'NB-HV-4826', vehicleCode: 'HC-01' })
    expect(m.json).toMatchObject({ ok: true, practitionerChanged: true, notified: false, vehicleCode: 'HC-01', toast: 'vehicleChanged' })
    expect(await visit('NB-HV-4826')).toMatchObject({ vehicleCode: 'HC-01', practitionerId: 'pr-mona' })
    expect((await covOf('NB-HV-4826')).state).toBe('covered')
    expect((await outboxOf('visit-eta-changed')).filter((o) => o.ref === 'NB-HV-4826')).toHaveLength(0)
    expect((await outboxOf('visit-assigned-practitioner'))[0]).toMatchObject({ ref: 'NB-HV-4826', to: { practitionerId: 'pr-mona' }, channels: ['app'] })
  })
  it('kit check ok; field: own vehicle only; out-of-service vehicles refuse it', async () => {
    expect((await call('kit-check', { code: 'HC-04', result: 'ok' })).json).toMatchObject({ toast: 'vehicleKitOk' })
    expect((await covOf('NB-HV-4826')).state).not.toBe('missing')
    expect((await call('kit-check', { code: 'HC-01', result: 'ok' }, { role: 'field' })).json.ok).toBe(true)
    expect((await call('kit-check', { code: 'HC-04', result: 'ok' }, { role: 'field' })).json.error).toBe('notYours')
    expect((await call('kit-check', { code: 'HC-05', result: 'ok' })).json.error).toBe('wrongStatus')
    expect((await call('kit-check', { code: 'HC-01', result: 'flag', items: {} })).json.error).toBe('nothingMissing')
    expect((await call('kit-check', { code: 'HC-01', result: 'ok' }, { role: 'receptionist' })).status).toBe(403)
    expect((await call('change-vehicle', { id: 'NB-HV-4826', check: true }, { role: 'field' })).status).toBe(403)
  })
  it('reorder: only patients whose arrival time changes are told (SMS + WhatsApp); done / current stops are locked', async () => {
    const order = ['NB-HV-4819', 'NB-HV-4827', 'NB-HV-4818']
    const chk = await call('reorder-route', { code: 'HC-01', order, check: true })
    expect(chk.json.ok).toBe(true)
    const changed = chk.json.changes.map((c) => c.visitId)
    expect(changed.length).toBeGreaterThan(0)
    expect((await call('reorder-route', { code: 'HC-01', order: ['NB-HV-4818', 'NB-HV-4819', 'NB-HV-4827'] })).json.error).toBe('lockedMoved')
    const r = await call('reorder-route', { code: 'HC-01', order })
    expect(r.json.toast).toBe('vehicleReordered')
    const sent = await outboxOf('visit-eta-changed')
    expect(sent.map((o) => o.ref).sort()).toEqual([...changed].sort())
    for (const o of sent) expect(o.channels).toContain('sms')
    expect((await readCollection('vehicleDays')).find((d) => d.vehicleCode === 'HC-01').routeOrder).toEqual(order)
  })
  it('out of service: check shows the moves; move applies them; keep leaves «No vehicle» + notification; back in service', async () => {
    const chk = await call('out-of-service', { code: 'HC-04', until: '2026-12-17', reason: 'maintenance', todayVisits: 'move', check: true })
    // Assigned and on-the-way visits both move (review fix): 4822 is on its way in HC-04.
    expect(chk.json.visits.map((v) => v.visitId)).toEqual(['NB-HV-4822', 'NB-HV-4810', 'NB-HV-4826'])
    expect(chk.json.moves.find((m) => m.visitId === 'NB-HV-4826')).toMatchObject({ to: 'HC-06' }) // the demo spare is free
    const run = await call('out-of-service', { code: 'HC-04', until: '2026-12-17', reason: 'maintenance', todayVisits: 'move' })
    expect(run.json).toMatchObject({ ok: true, toast: 'vehicleOutOfService' })
    expect((await visit('NB-HV-4826')).vehicleCode).toBe('HC-06')
    expect((await call('out-of-service', { code: 'HC-04', until: '2026-12-17', reason: 'maintenance', todayVisits: 'move' })).json.error).toBe('wrongStatus')
    expect((await call('back-in-service', { code: 'HC-04' })).json.vehicle.outOfService).toBeNull()
    await call('out-of-service', { code: 'HC-02', until: '2026-12-13', reason: 'accident', todayVisits: 'keep' })
    // 4813 (Sarah, assigned) loses its vehicle; Saud's 4814 waits for his answer (v1.3) and keeps HC-02 + its holds.
    expect((await visit('NB-HV-4813')).vehicleCode).toBeNull()
    expect((await covOf('NB-HV-4813')).state).toBe('none')
    expect((await visit('NB-HV-4814')).vehicleCode).toBe('HC-02')
    expect((await readCollection('notifications')).some((n) => n.kind === 'vehicle-out-of-service' && n.ref === 'HC-02')).toBe(true)
    expect((await call('out-of-service', { code: 'HC-01', until: '2026-12-01', reason: 'maintenance', todayVisits: 'keep' })).json.error).toBe('dateInvalid')
  })
  it('add / edit vehicle: next code, plate rules, ambulance driver, services must be home services', async () => {
    const body = { type: 'equipped', plate: { letters: 'ا ب د', number: '٤٥' }, branchId: 'aziziyah', visitsPerDay: 6, serviceIds: ['svc-hhc-nursing'], kitIds: ['nursing-bag'], defaultCrew: ['pr-turki'], docs: { registration: '2027-05-01', insurance: '2027-02-01', inspection: null } }
    const a = await call('add-vehicle', body)
    expect(a.json).toMatchObject({ ok: true, toast: 'vehicleAdded', vehicle: { code: 'HC-07', plate: { letters: 'أ ب د', number: '45' } } })
    expect((await call('add-vehicle', body)).json.error).toBe('plateTaken')
    expect((await call('add-vehicle', { ...body, plate: { letters: 'ف', number: '1' } })).json.error).toBe('plateInvalid')
    expect((await call('add-vehicle', { ...body, plate: { letters: 'ر', number: '1' }, type: 'ambulance' })).json.error).toBe('driverRequired')
    const other = (await readCollection('services')).find((x) => x.visitType !== 'home').id
    expect((await call('add-vehicle', { ...body, plate: { letters: 'ر', number: '1' }, serviceIds: [other] })).json.error).toBe('serviceNotHome')
    expect((await call('add-vehicle', { ...body, plate: { letters: 'ر', number: '1' }, docs: { insurance: '2027-13-40' } })).json.error).toBe('dateInvalid')
    const amb = await call('add-vehicle', { ...body, plate: { letters: 'ر', number: '1' }, type: 'ambulance', driver: { name: 'سعد', mobile: '0551112233' } })
    expect(amb.json.vehicle.driver.mobileMasked).toBe('+966 5• ••• 2233')
    expect(JSON.stringify(amb.json)).not.toContain('1112233')
    const e = await call('edit-vehicle', { ...body, code: 'HC-07', visitsPerDay: 8 })
    expect(e.json).toMatchObject({ toast: 'vehicleSaved', vehicle: { code: 'HC-07', visitsPerDay: 8 } })
    expect((await call('add-vehicle', body, { role: 'field' })).status).toBe(403)
  })
  it("assign: default = the practitioner's vehicle; an explicit vehicle without the kit → 409; check returns the coverage line", async () => {
    const chk = await call('assign', { id: 'NB-HV-4823', check: true })
    expect(chk.json.suggestion).toMatchObject({ practitionerId: 'pr-mona', vehicleCode: 'HC-01' })
    expect(chk.json.vehicles[0]).toMatchObject({ code: 'HC-01', ok: true })
    expect((await call('assign', { id: 'NB-HV-4823', practitionerId: 'pr-mona', vehicleCode: 'HC-03' })).json.error).toBe('vehicleMissingKit')
    expect((await call('assign', { id: 'NB-HV-4823', practitionerId: 'pr-mona' })).json.visit.vehicleCode).toBe('HC-01')
    const auto = await call('auto-assign', {})
    expect(auto.json.assigned.map((x) => [x.id, x.vehicleCode])).toEqual([['NB-HV-4824', 'HC-03'], ['NB-HV-4825', 'HC-02']])
  })
  it('review fixes: another day counts the kits a vehicle carries; assign needs the crew; doc-due raised once on save', async () => {
    // Tomorrow nobody has checked yet: HC-01 still covers 4826 (it carries the IV kit).
    await updateCollection('visits', (xs) => xs.map((x) => (x.id === 'NB-HV-4826' ? { ...x, date: '2026-12-14' } : x)))
    const c = await call('change-vehicle', { id: 'NB-HV-4826', check: true })
    expect(c.json.candidates.find((x) => x.code === 'HC-01')).toMatchObject({ ok: true })
    // Assign: HC-01 carries the kit but Turki isn't in its crew → refused; the preview marks it 'crew'.
    const chk = await call('assign', { id: 'NB-HV-4823', practitionerId: 'pr-turki', check: true })
    expect(chk.json.vehicles.filter((v) => v.ok).every((v) => v.crew.some((p) => p.id === 'pr-turki'))).toBe(true)
    // Doc due: saving a vehicle whose inspection is 10 days away raises one notification, not two.
    const body = { type: 'car', plate: { letters: 'ر س ص', number: '77' }, branchId: 'aziziyah', visitsPerDay: 6, serviceIds: ['svc-hhc-nursing'], kitIds: ['nursing-bag'], defaultCrew: [], docs: { registration: '2027-05-01', insurance: '2027-02-01', inspection: '2026-12-23' } }
    const a = await call('add-vehicle', body)
    await call('edit-vehicle', { ...body, code: a.json.vehicle.code })
    const due = (await readCollection('notifications')).filter((n) => n.kind === 'vehicle-doc-due' && n.ref === a.json.vehicle.code)
    expect(due).toHaveLength(1)
    expect(due[0].data).toMatchObject({ doc: 'inspection', date: '2026-12-23', days: 10 })
  })
  it('assign from the Visits list / visit page: check + row gives the Assign dialog row; visit detail carries it', async () => {
    const r = await call('assign', { id: 'NB-HV-4824', check: true, row: true })
    expect(r.json.row).toMatchObject({ id: 'NB-HV-4824', suggestion: { practitionerId: 'pr-rima', vehicle: { code: 'HC-03' } } })
    expect(r.json.row.candidates.length).toBeGreaterThan(0)
    expect((await HC.visitDetail(await sessionAs('admin'), 'NB-HV-4824')).assign).toMatchObject({ id: 'NB-HV-4824' })
    expect((await HC.visitDetail(await sessionAs('admin'), 'NB-HV-4826')).assign).toBeNull()
    expect((await call('assign', { id: 'NB-HV-4826', check: true, row: true })).json.error).toBe('wrongStatus')
  })
  it('tracking link: the vehicle line once the vehicle has started (Q6)', async () => {
    await call('send-tracking-link', { id: 'NB-HV-4826' })
    expect((await outboxOf('tracking-link')).at(-1).vehicle).toMatchObject({ code: 'HC-04', type: 'equipped', plate: { number: '4821', latin: 'B N D' } })
    await updateCollection('vehicleDays', (xs) => xs.map((d) => (d.vehicleCode === 'HC-04' ? { ...d, startedAt: null } : d)))
    await call('send-tracking-link', { id: 'NB-HV-4826' })
    expect((await outboxOf('tracking-link')).at(-1).vehicle).toBeNull()
  })
})
