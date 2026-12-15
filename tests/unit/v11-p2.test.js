// v1.1 plumbing P2: Bookings export (#9) — GET CSV of the list's filters, scoped like the list, no contacts.
import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const env = vi.hoisted(() => ({ role: 'admin' }))
process.env.PP_DATA_DIR = mkdtempSync(path.join(os.tmpdir(), 'pp-v11p2-'))

vi.mock('server-only', () => ({}))
vi.mock('next/server', () => ({ connection: async () => {} }))
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: (k) => (k === 'pp_as' && env.role ? { value: env.role } : undefined) }),
}))
// The export reads its labels with getTranslations (status / channel / payment live in messages/<l>/bookings.json).
vi.mock('next-intl/server', async () => {
  const { createTranslator } = await import('next-intl')
  const { readFileSync } = await import('node:fs')
  const read = (locale, ns) => JSON.parse(readFileSync(`messages/${locale}/${ns}.json`, 'utf8'))
  return {
    getLocale: async () => 'en',
    getTranslations: async ({ locale, namespace }) => createTranslator({ locale, namespace, messages: { [namespace]: read(locale, namespace) } }),
  }
})
vi.mock('@/i18n/navigation', () => ({
  redirect: ({ href, locale }) => {
    throw Object.assign(new Error('REDIRECT'), { href, locale })
  },
}))

const { resetStore, readCollection } = await import('@/lib/server/store')
const { getSession } = await import('@/lib/server/session')
const BOOK = await import('@/lib/server/bookings')
const { GET } = await import('@/app/api/actions/bookings/export/route.js')
const HOST = 'localhost:3400'
const get = async (query, role = 'admin') => {
  env.role = role
  const res = await GET(new Request(`http://${HOST}/api/actions/bookings/export?${query}`))
  return { res, text: res.status === 200 ? new TextDecoder('utf-8', { ignoreBOM: true }).decode(new Uint8Array(await res.arrayBuffer())) : null }
}

beforeEach(async () => {
  await resetStore()
})
afterAll(async () => {
  await resetStore()
  rmSync(process.env.PP_DATA_DIR, { recursive: true, force: true })
})

describe('bookings export (v1.1 #9)', () => {
  it('CSV with BOM, all pages of the list filters (default: this week), same rows as bookingsPage', async () => {
    const { res, text } = await get('locale=en')
    expect(res.status).toBe(200)
    expect(res.headers.get('content-disposition')).toContain('bookings-en.csv')
    expect(text.charCodeAt(0)).toBe(0xfeff)
    const lines = text.slice(1).split('\r\n')
    expect(lines[0]).toContain('Booking ID')
    env.role = 'admin'
    const s = await getSession()
    const week = await BOOK.bookingsPage(s, { from: '2026-12-13', to: '2026-12-19', perPage: 50 })
    expect(week.total).toBeGreaterThan(8) // more than one list page
    expect(lines).toHaveLength(week.total + 1)
    expect(text).toContain('13 Dec 2026')
  })
  it('filters follow the List tab URL (?range, ?ch, ?status, ?q); Arabic labels; no contacts', async () => {
    const { text } = await get('locale=ar&range=today&ch=nabdi')
    const rows = text.slice(1).split('\r\n').slice(1)
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.every((r) => r.includes('نبضي'))).toBe(true)
    const patients = await readCollection('patients')
    for (const p of patients) if (p.phoneMasked) expect(text).not.toContain(p.phoneMasked)
    expect(text).not.toMatch(/\+966|05\d/)
    const cancelled = await get('locale=en&range=all&status=cancelled')
    const cRows = cancelled.text.slice(1).split('\r\n').slice(1)
    expect(cRows.length).toBeGreaterThan(0)
    expect(cRows.every((r) => r.includes('Cancelled'))).toBe(true)
  })
  it('403 where the Bookings module is hidden for the role', async () => {
    env.role = 'field'
    const s = await getSession()
    if (s.hiddenModules.includes('bookings')) expect((await get('locale=en', 'field')).res.status).toBe(403)
    else expect((await get('locale=en', 'field')).res.status).toBe(200)
  })
})
