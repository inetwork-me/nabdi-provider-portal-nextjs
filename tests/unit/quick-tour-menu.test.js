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
