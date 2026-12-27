import { describe, it, expect } from 'vitest'
import { TOURS, TOUR_KEYS, pageTourModule, sectionTours } from '@/lib/domain/tours'

const keysOf = (mod) => TOURS.filter((t) => t.module === mod).map((t) => t.key)

// User menu «جولة سريعة»: the flows of the page's module, the page's own tour first; Dashboard = suggested.
describe('sectionTours', () => {
  it('maps pages to their module (booking cases are Bookings)', () => {
    expect(pageTourModule('/bookings/cases/C-1/pay')).toBe('bookings')
    expect(pageTourModule('/home-care/visits')).toBe('home-care')
    expect(pageTourModule('/')).toBeNull()
    expect(pageTourModule('/notifications')).toBeNull()
  })
  it('lists every flow of the module in registry order', () => {
    for (const mod of ['bookings', 'schedule', 'services', 'home-care', 'finance', 'reviews', 'settings']) {
      expect(sectionTours(`/${mod}`).filter((k) => keysOf(mod).includes(k))).toEqual(keysOf(mod))
      expect(keysOf(mod).length).toBeGreaterThan(1)
    }
  })
  it('puts the page tour first and keeps only what the role can run', () => {
    const fin = keysOf('finance')
    expect(sectionTours('/finance/invoices', TOUR_KEYS, fin[1])[0]).toBe(fin[1])
    expect(sectionTours('/finance', [fin[0]])).toEqual([fin[0]])
    // No flow of this module for the role → the suggested ones (the menu always has a tour).
    expect(sectionTours('/reviews', [fin[0]], null, ['firstDay', fin[0]])).toEqual([fin[0]])
  })
  it('Dashboard: the suggested tours the role can run, then tours that start there', () => {
    const list = sectionTours('/', TOUR_KEYS, null, ['firstDay', 'reply-request'])
    expect(list.slice(0, 2)).toEqual(['firstDay', 'reply-request'])
    expect(sectionTours('/', ['reply-request'], null, ['firstDay', 'reply-request'])).toEqual(['reply-request'])
  })
})

// V1.4 «جولة سريعة» groups (Supply v1.5): this page / the rest of the module / app-wide.
describe('quickTourGroups', async () => {
  const { quickTourGroups, TOUR_BY_KEY } = await import('@/lib/domain/tours')
  it('splits a module into this page and the rest, no tour twice', () => {
    const g = quickTourGroups('/bookings', TOUR_KEYS, 'reply-request')
    expect(g.here[0]).toBe('reply-request')
    expect(g.here.some((k) => g.section.includes(k))).toBe(false)
    expect([...g.here, ...g.section].sort()).toEqual(sectionTours('/bookings').sort())
  })
  it('app-wide tours sit only in the shell group', () => {
    const g = quickTourGroups('/finance', TOUR_KEYS)
    for (const k of g.shell) expect(TOUR_BY_KEY[k].shell).toBe(true)
    for (const k of [...g.here, ...g.section]) expect(TOUR_BY_KEY[k].shell).toBe(false)
  })
})
