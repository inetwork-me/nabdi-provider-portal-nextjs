import { describe, expect, it } from 'vitest'
import { layoutLanes } from '@/components/portal/booking-calendar/shared'
import { slotLabel, sundayOf } from '@/components/portal/bookings/new/booking-format'

describe('layoutLanes (Wave 2 calendar)', () => {
  it('keeps blocks that overlap nothing full width', () => {
    const out = layoutLanes([{ id: 'a', start: '09:00', minutes: 30 }, { id: 'b', start: '09:30', minutes: 30 }])
    expect(out.map((b) => [b.id, b.lane, b.lanes])).toEqual([['a', 0, 1], ['b', 0, 1]])
  })
  it('puts overlapping blocks side by side and reuses free lanes', () => {
    const out = layoutLanes([
      { id: 'a', start: '10:00', minutes: 30 },
      { id: 'b', start: '10:35', minutes: 30 },
      { id: 'c', start: '11:00', minutes: 30 },
      { id: 'd', start: '11:10', minutes: 10 },
    ])
    const by = Object.fromEntries(out.map((b) => [b.id, [b.lane, b.lanes]]))
    expect(by.a).toEqual([0, 1])
    // b (10:35–11:05) and c overlap; d (11:10) overlaps c only, so it reuses b's lane
    expect([by.b, by.c, by.d]).toEqual([[0, 2], [1, 2], [0, 2]])
  })
})

describe('new booking format', () => {
  it('builds the drawn slot line', () => {
    expect(slotLabel('2026-12-14', '16:30', 'en')).toBe('Mon 5 Rajab · 4:30 PM')
    expect(slotLabel('2026-12-14', '16:30', 'ar')).toMatch(/5 رجب · 4:30 م$/)
  })
  it('finds the Sunday of a week', () => {
    expect(sundayOf('2026-12-14')).toBe('2026-12-13')
    expect(sundayOf('2026-12-19')).toBe('2026-12-13')
  })
})
