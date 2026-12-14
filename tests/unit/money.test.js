import { describe, it, expect } from 'vitest'
import { vat, totals, formatMoney, formatAmount, sar, linesTotal, netFromGross, vatFromGross, withVat } from '@/lib/money'

describe('money', () => {
  it('VAT 15% in halalas', () => {
    expect(vat(sar(8705))).toBe(sar(1305.75))
    expect(totals(sar(8030)).total).toBe(sar(9234.5))
    expect(totals(sar(736)).vat).toBe(sar(110.4))
  })
  it('line totals', () => {
    expect(linesTotal([{ qty: 250, unit: sar(22) }, { qty: 280, unit: sar(14.5) }, { qty: 120, unit: sar(9) }])).toBe(sar(10640))
  })
  it('formats EN and AR', () => {
    expect(formatMoney(sar(1234.5), 'en')).toBe('SAR 1,234.50')
    expect(formatMoney(sar(1234.5), 'ar')).toBe('ر.س \u20661,234.50\u2069')
    expect(formatMoney(sar(1234.5), 'ar', { inline: true })).toBe('1,234.50 ر.س')
    expect(formatMoney(sar(17089), 'en', { decimals: false })).toBe('SAR 17,089')
    expect(formatAmount(sar(4350), { decimals: 'auto' })).toBe('4,350')
  })
  it('VAT rounds symmetrically', () => {
    expect(vat(1250)).toBe(188)
    expect(vat(-1250)).toBe(-188)
  })
  it('net and VAT inside a VAT-inclusive amount', () => {
    expect(netFromGross(sar(115))).toBe(sar(100))
    expect(vatFromGross(sar(115))).toBe(sar(15))
    expect(netFromGross(51800)).toBe(45043) // 40 × 12.95 inclusive → 450.43 net (450.4348)
    expect(vatFromGross(51800)).toBe(6757)
    expect(netFromGross(1)).toBe(1) // 0.87 → 1
    expect(netFromGross(-51800)).toBe(-45043) // symmetric
    expect(vatFromGross(-51800)).toBe(-6757)
    expect(netFromGross(0)).toBe(0)
    expect(Object.is(netFromGross(-0), 0)).toBe(true)
    for (const n of [1, 99, 12345, 1739130]) expect(netFromGross(withVat(n))).toBe(n) // round trip
    expect(netFromGross(sar(110), 0.1)).toBe(sar(100))
  })
  it('negatives keep the minus in front', () => {
    expect(formatMoney(-sar(3450), 'en')).toBe('\u2212SAR 3,450.00')
    expect(formatMoney(-sar(54), 'ar')).toBe('ر.س \u2066\u221254.00\u2069')
    expect(formatMoney(-sar(54), 'ar', { inline: true })).toBe('\u2066\u221254.00\u2069 ر.س')
    expect(formatMoney(-sar(760), 'ar', { currency: false })).toBe('\u2066\u2212760.00\u2069')
    expect(formatMoney(sar(2090), 'en', { sign: 'always' })).toBe('+SAR 2,090.00')
  })
})

import { compactAmount, formatMoney as fm } from '@/lib/money'
describe('compact money (768 KPIs)', () => {
  it('millions and thousands per locale', () => {
    expect(compactAmount(128456000, 'en')).toBe('1.28M')
    expect(compactAmount(128456000, 'ar')).toBe('1.28 مليون')
    expect(compactAmount(34218000, 'en')).toBe('342K')
    expect(compactAmount(95000, 'en')).toBe('950')
    expect(fm(128456000, 'ar', { compact: true })).toBe('1.28 مليون ر.س')
    expect(fm(128456000, 'en', { compact: true })).toBe('SAR 1.28M')
  })
})
