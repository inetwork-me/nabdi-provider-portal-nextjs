/**
 * Money is stored as integer halalas (1 SAR = 100 halalas). One formatter for the whole app.
 * EN "SAR 1,234.50" · AR shown "1,234.50 ر.س" (ر.س on the right, see formatMoney) · Latin digits · negatives use U+2212 "−".
 */
export const VAT_RATE = 0.15
const MINUS = '\u2212'
const LRM = '\u200E'
const LRI = '\u2066' // left-to-right isolate
const PDI = '\u2069'

export const sar = (riyals) => Math.round(Number(riyals) * 100)
export const toRiyals = (halalas) => halalas / 100

/** VAT on a net amount in halalas (rounded half up to the halala). */
export function vat(netHalalas, rate = VAT_RATE) {
  // Symmetric rounding so credit notes mirror invoices.
  return Math.sign(netHalalas) * Math.round(Math.abs(netHalalas) * rate)
}
export function withVat(netHalalas, rate = VAT_RATE) {
  return netHalalas + vat(netHalalas, rate)
}
/**
 * Net amount inside a VAT-inclusive (gross) amount: round(gross × 100 / (100 + rate × 100)), i.e. gross / 1.15,
 * rounded half up to the halala and symmetric (like vat()) so a refund mirrors the sale.
 */
export function netFromGross(grossHalalas, rate = VAT_RATE) {
  const pct = Math.round(rate * 10000) // basis points, avoids 1.15 float error
  return Math.sign(grossHalalas) * Math.round((Math.abs(grossHalalas) * 10000) / (10000 + pct)) || 0
}
/** VAT inside a VAT-inclusive amount = gross − netFromGross(gross). */
export function vatFromGross(grossHalalas, rate = VAT_RATE) {
  return grossHalalas - netFromGross(grossHalalas, rate)
}
/** Sum of line totals: lines = [{ qty, unit }] (unit in halalas). */
export function linesTotal(lines) {
  return lines.reduce((s, l) => s + Math.round(l.qty * l.unit), 0)
}
export function totals(netHalalas, { discount = 0, delivery = 0, rate = VAT_RATE } = {}) {
  const taxable = netHalalas - discount + delivery
  const tax = vat(taxable, rate)
  return { subtotal: netHalalas, discount, delivery, vat: tax, total: taxable + tax }
}

/** Compact riyals for tight 768 layouts: 1,284,560 → "1.28M" / «1.28 مليون»; 342,180 → "342K" / «342 ألف»; under 1,000 as is. */
export function compactAmount(halalas, locale = 'en') {
  const r = Math.abs(halalas) / 100
  const fmt = (v) => v.toLocaleString('en-US', { maximumFractionDigits: v < 10 ? 2 : v < 100 ? 1 : 0 })
  if (r >= 1e6) return locale === 'ar' ? `${fmt(r / 1e6)} مليون` : `${fmt(r / 1e6)}M`
  if (r >= 1e3) return locale === 'ar' ? `${fmt(r / 1e3)} ألف` : `${fmt(r / 1e3)}K`
  return fmt(r)
}

/** Number only: "1,234.50" (decimals: true | false | 'auto' → drop ".00"). */
export function formatAmount(halalas, { decimals = true } = {}) {
  const abs = Math.abs(halalas) / 100
  const showDec = decimals === 'auto' ? halalas % 100 !== 0 : decimals
  return abs.toLocaleString('en-US', { minimumFractionDigits: showDec ? 2 : 0, maximumFractionDigits: showDec ? 2 : 0 })
}

/**
 * "SAR 1,234.50" / «ر.س 1,234.50» (shown as "1,234.50 ر.س"). opts: { decimals, sign: 'auto'|'always'|'never', currency: true,
 * compact, inline }
 * Arabic (Figma, Wave 5 Q1): a standalone amount is drawn with the number on the LEFT and ر.س on its RIGHT
 * ("2,252.17 ر.س", "−259.00 ر.س"), so ر.س comes first in reading order and the signed number is an LTR isolate.
 * Inside an Arabic sentence or caption (`inline: true`) Figma keeps the reading order «استرداد 150.00 ر.س لمنيرة»:
 * number first, ر.س after it (visually on its left). Compact amounts carry an Arabic word and always read in order.
 */
export function formatMoney(halalas, locale = 'ar', { decimals = true, sign = 'auto', currency = true, compact = false, inline = false } = {}) {
  const n = compact ? compactAmount(halalas, locale) : formatAmount(halalas, { decimals })
  const neg = halalas < 0
  const s = neg && sign !== 'never' ? MINUS : !neg && sign === 'always' && halalas !== 0 ? '+' : ''
  if (locale === 'ar') {
    if (!currency) return s ? `${LRI}${s}${n}${PDI}` : n
    if (compact || inline) return `${s ? `${LRI}${s}${n}${PDI}` : n} ر.س`
    return `ر.س ${LRI}${s}${n}${PDI}`
  }
  return currency ? `${s}SAR ${n}` : `${s}${n}`
}

/** Percent with Latin digits, LRM-wrapped for RTL ("‎8.4%‎"). */
export function formatPercent(value, { decimals = 1, locale = 'ar' } = {}) {
  const t = `${Number(value).toFixed(decimals).replace(/\.0+$/, '')}%`
  return locale === 'ar' ? `${LRM}${t}${LRM}` : t
}
