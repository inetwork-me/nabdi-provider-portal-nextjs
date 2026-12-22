// v1.2 «العدة المطلوبة» (brief §7.9, Q5): services add / edit-pending / resend take `kitIds` (home visits only, KIT_IDS),
// the form options carry the kit catalogue (no pair row), the home service detail lists practitioners + kits, and a
// changed kit list writes a 'kits' log row with the kit names. Same harness as wave3-review.test.js.
import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const env = vi.hoisted(() => ({ role: 'admin' }))
process.env.PP_DATA_DIR = mkdtempSync(path.join(os.tmpdir(), 'pp-v12k-'))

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

const { resetStore, readCollection } = await import('@/lib/server/store')
const { getSession } = await import('@/lib/server/session')
const SVC = await import('@/lib/server/services')
const routes = {}
for (const n of ['add', 'edit-pending', 'resend']) routes[n] = (await import(`@/app/api/actions/services/${n}/route.js`)).POST
const HOST = 'localhost:3400'
async function call(name, body, { role = 'admin' } = {}) {
  env.role = role
  const req = new Request(`http://${HOST}/api/actions/services/${name}`, { method: 'POST', headers: { 'content-type': 'application/json', host: HOST }, body: JSON.stringify(body) })
  const res = await routes[name](req)
  return { status: res.status, json: await res.json() }
}
async function sessionAs(role) {
  env.role = role
  return getSession()
}
const NEW = { name: { ar: 'محلول وريدي بالبيت', en: 'IV drip at home' }, category: 'home-care', visitType: 'home', durationMin: 45, priceHalalas: 22000, branchIds: ['aziziyah'] }

beforeEach(async () => {
  await resetStore()
})
afterAll(async () => {
  await resetStore()
  rmSync(process.env.PP_DATA_DIR, { recursive: true, force: true })
})

describe('v1.2 services · kit needed', () => {
  it('form options list the kit catalogue without the display-only pair row', async () => {
    const o = await SVC.serviceFormOptions(await sessionAs('admin'))
    const ids = o.kits.map((k) => k.id)
    expect(ids).toContain('iv-kit')
    expect(ids).not.toContain('sample-pair')
    expect(o.kits.find((k) => k.id === 'iv-kit').name).toEqual({ ar: 'عدة المحلول الوريدي وحامل المحلول', en: 'IV kit and drip stand' })
  })

  it('add stores kitIds on a home service and drops them on a clinic service; unknown ids are refused', async () => {
    const a = await call('add', { ...NEW, kitIds: ['iv-kit'] })
    expect(a.json.service.kitIds).toEqual(['iv-kit'])
    expect(a.json.request.proposed.kitIds).toEqual(['iv-kit'])
    const c = await call('add', { ...NEW, name: { ar: 'كشف', en: 'Consult' }, visitType: 'clinic', kitIds: ['iv-kit'] })
    expect(c.json.service.kitIds).toEqual([])
    expect((await call('add', { ...NEW, kitIds: ['spaceship'] })).status).toBe(400)
    expect((await call('add', { ...NEW, kitIds: ['iv-kit', 'iv-kit'] })).status).toBe(400)
  })

  it('coordinator (home-services) may set kits on a home service', async () => {
    const r = await call('add', { ...NEW, kitIds: ['sample-kit', 'sample-cooler'] }, { role: 'coordinator' })
    expect(r.json.service.kitIds).toEqual(['sample-kit', 'sample-cooler'])
  })

  it('edit-pending: a kit change alone is a change, logs a kits row; no kitIds keeps the current kits', async () => {
    const svc = (await readCollection('services')).find((x) => x.id === 'svc-hhc-iv')
    const body = { id: svc.id, name: svc.name, category: svc.category, nabdiSpecialty: svc.nabdiSpecialty, visitType: 'home', clinicId: svc.clinicId, durationMin: svc.durationMin, priceHalalas: svc.priceHalalas, branchIds: svc.branchIds, description: svc.description }
    expect((await call('edit-pending', body)).json.error).toBe('noChange')
    const r = await call('edit-pending', { ...body, kitIds: ['iv-kit', 'nursing-bag'] })
    expect(r.json.service.kitIds).toEqual(['nursing-bag', 'iv-kit'])
    const log = await SVC.logFor(await sessionAs('admin'), { serviceId: 'svc-hhc-iv', days: 'all' })
    const kits = log.rows.find((x) => x.kind === 'kits')
    expect(kits.to).toEqual(['nursing-bag', 'iv-kit'])
    expect(kits.kitNames.map((n) => n.en)).toEqual(['Nursing bag', 'IV kit and drip stand'])
  })

  it('home service detail: kits + practitioners (on leave today left out), no doctors', async () => {
    const d = await SVC.serviceDetail(await sessionAs('admin'), 'svc-hhc-nursing')
    expect(d.kits.map((k) => k.id)).toEqual(['nursing-bag'])
    expect(d.practitioners.map((p) => p.id)).toEqual(['pr-mona', 'pr-turki', 'pr-yasser'])
    expect(d.practitioners[0]).toMatchObject({ days: [0, 1, 2, 3, 4], from: '07:00', to: '15:00' })
    expect(d.breakdown.gross).toBe(30000)
    const clinic = await SVC.serviceDetail(await sessionAs('admin'), 'svc-derm-consult')
    expect(clinic.practitioners).toEqual([])
  })
})
