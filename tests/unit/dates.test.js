import { describe, it, expect } from 'vitest'
import { toHijri, fromHijri, hijriMonthLength, formatHijri, formatReadout, formatHijriNumeric, monthGrid, FIXTURE_TODAY } from '@/lib/dates'

describe('Umm al-Qura conversions', () => {
  it('1 Jumada II 1448 = 11 Nov 2026', () => {
    expect(fromHijri(1448, 6, 1)).toBe('2026-11-11')
    expect(toHijri('2026-11-11')).toEqual({ year: 1448, month: 6, day: 1 })
  })
  it('1 Rajab 1448 = 10 Dec 2026', () => {
    expect(fromHijri(1448, 7, 1)).toBe('2026-12-10')
  })
  it('fixture today = 28 Jumada II 1448', () => {
    expect(toHijri(FIXTURE_TODAY)).toEqual({ year: 1448, month: 6, day: 28 })
  })
  it('round-trips a whole year', () => {
    for (let m = 1; m <= 12; m++) for (const d of [1, 15, 29]) {
      const iso = fromHijri(1449, m, d)
      expect(toHijri(iso)).toEqual({ year: 1449, month: m, day: d })
    }
  })
  it('Jumada II 1448 has 29 days', () => {
    expect(hijriMonthLength(1448, 6)).toBe(29)
  })
})

describe('formatting', () => {
  it('formats Hijri in both languages with Latin digits', () => {
    expect(formatHijri('2026-12-09', 'en')).toBe('29 Jumada II 1448')
    expect(formatHijri('2026-12-09', 'ar')).toMatch(/^29 .+ 1448$/)
    expect(formatHijriNumeric('2026-12-08')).toBe('28/06/1448')
  })
  it('readout line', () => {
    expect(formatReadout('2026-12-09', 'en')).toBe('Wed 29 Jumada II 1448 AH · 9 Dec 2026')
  })
  it('month grid starts on Sunday and marks outside days', () => {
    const g = monthGrid('hijri', 1448, 6)
    expect(g.weeks[0][0].iso).toBe('2026-11-08') // Sunday before Wed 11 Nov
    expect(g.weeks[0][3]).toMatchObject({ iso: '2026-11-11', day: 1, altDay: 11, outside: false })
    expect(g.weeks.flat().filter((c) => !c.outside)).toHaveLength(29)
  })
})
