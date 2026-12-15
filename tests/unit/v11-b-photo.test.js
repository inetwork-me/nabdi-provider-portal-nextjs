// v1.1 B (#2): settings/photo { main: i } moves photo i to the front; bad indexes are refused.
// Same harness as wave6-routes.test.js (scratch store, mocked Next request APIs, role from the mocked cookie).
import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const env = vi.hoisted(() => ({ role: 'admin' }))
process.env.PP_DATA_DIR = mkdtempSync(path.join(os.tmpdir(), 'pp-v11b-'))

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
const photo = (await import('@/app/api/actions/settings/photo/route.js')).POST
const HOST = 'localhost:3400'
async function call(body, role = 'admin') {
  env.role = role
  const req = new Request(`http://${HOST}/api/actions/settings/photo`, { method: 'POST', headers: { 'content-type': 'application/json', host: HOST }, body: JSON.stringify(body) })
  const res = await photo(req)
  return { status: res.status, json: await res.json() }
}
const ids = async () => (await readCollection('org')).photos.map((p) => p.id ?? p.name)

beforeEach(async () => {
  await resetStore()
})
afterAll(async () => {
  await resetStore()
  rmSync(process.env.PP_DATA_DIR, { recursive: true, force: true })
})

describe('settings/photo { main }', () => {
  it('moves photo i to index 0 and keeps the others in order', async () => {
    const before = await ids()
    expect(before.length).toBeGreaterThanOrEqual(3)
    const res = await call({ main: 2 })
    expect(res.status).toBe(200)
    const after = await ids()
    expect(after).toEqual([before[2], before[0], before[1], ...before.slice(3)])
    expect(after).toHaveLength(before.length)
  })

  it('main 0 is a no-op; out-of-range, negative or non-integer indexes are refused (400 invalidBody) and change nothing', async () => {
    const before = await ids()
    expect((await call({ main: 0 })).status).toBe(200)
    expect(await ids()).toEqual(before)
    for (const main of [before.length, -1, 1.5, '1']) expect((await call({ main })).status).toBe(400)
    expect(await ids()).toEqual(before)
  })

  it('org admin only', async () => {
    expect((await call({ main: 1 }, 'receptionist')).status).toBe(403)
  })
})
