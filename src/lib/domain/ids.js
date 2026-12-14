/**
 * Document numbers: PREFIX-<Hijri year>-<sequence>, e.g. PO-1448-126, INV-1448-0318, PAY-1448-0141.
 * Sequence width: inferred from the existing ids of that prefix and year (the widest seen);
 * with none, the default map: 4 for INV, PAY and OFR, 3 for everything else (PO, SO, RFQ, GRN, RET).
 */
const LRI = '⁦' // left-to-right isolate
const PDI = '⁩' // pop directional isolate

export const DOC_PREFIXES = ['PO', 'SO', 'RFQ', 'INV', 'GRN', 'RET', 'PAY', 'OFR', 'WO', 'MAN', 'CN']

const WIDE = ['INV', 'PAY', 'OFR']

/** Default sequence width per prefix: INV, PAY, OFR → 4, others → 3. */
export function docWidth(prefix) {
  return WIDE.includes(prefix) ? 4 : 3
}

const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Next document number = highest existing sequence for this prefix and Hijri year + 1, zero-padded.
 * Width: `width` when given; else the widest sequence among existing ids of this prefix and year; else docWidth(prefix).
 * Ids of other prefixes or years are ignored; numbers longer than the width are never truncated.
 * nextDocNo(['PO-1448-125'], 'PO', 1448) → 'PO-1448-126';  nextDocNo(['PAY-1448-0141'], 'PAY', 1448) → 'PAY-1448-0142'.
 */
export function nextDocNo(existingIds = [], prefix, hijriYear, width) {
  const re = new RegExp(`^${esc(prefix)}-${esc(hijriYear)}-(\\d+)$`)
  let max = 0
  let seen = 0
  for (const id of existingIds ?? []) {
    const m = re.exec(String(id))
    if (m) {
      max = Math.max(max, Number(m[1]))
      seen = Math.max(seen, m[1].length)
    }
  }
  const w = width ?? (seen || docWidth(prefix))
  return `${prefix}-${hijriYear}-${String(max + 1).padStart(w, '0')}`
}

/**
 * True for PREFIX-YYYY-NNN… (a known prefix, a 4-digit year, at least the prefix's width in digits).
 * With `prefix` it must also be that prefix.
 */
export function isDocNo(text, prefix) {
  const m = /^([A-Z]{2,3})-(\d{4})-(\d+)$/.exec(String(text ?? ''))
  if (!m || !DOC_PREFIXES.includes(m[1])) return false
  if (prefix && m[1] !== prefix) return false
  return m[3].length >= docWidth(m[1])
}

/** Wraps text in a left-to-right isolate (LRI … PDI) so document, phone and batch numbers stay LTR inside Arabic. Idempotent. */
export function ltr(text) {
  const s = String(text ?? '')
  if (!s || (s.startsWith(LRI) && s.endsWith(PDI))) return s
  return `${LRI}${s}${PDI}`
}

/**
 * Nabdi reference numbers (Wave 2): NB-B-#### bookings and requests (one number space: an accepted request keeps its
 * number as the booking), NB-C-#### cases, NB-P-#### pay-at-clinic payments. No Hijri year. Next = highest existing
 * number of that kind + 1 (rows or ids; other kinds ignored), padded to 4 digits.
 */
function nextNabdiNo(kind, rows = []) {
  const re = new RegExp(`^NB-${kind}-(\\d+)$`)
  let max = 0
  for (const r of rows ?? []) {
    const m = re.exec(String(typeof r === 'string' ? r : r?.id))
    if (m) max = Math.max(max, Number(m[1]))
  }
  return `NB-${kind}-${String(max + 1).padStart(4, '0')}`
}
/** nextBookingNo([...requests, ...bookings]) → 'NB-B-4825'. Pass BOTH collections. */
export const nextBookingNo = (rows) => nextNabdiNo('B', rows)
export const nextCaseNo = (rows) => nextNabdiNo('C', rows)
export const nextPaymentNo = (rows) => nextNabdiNo('P', rows)

/**
 * Wave 5 sequences without a Hijri year: RF-#### refunds, RQ-#### refund requests, RV-#### reviews.
 * nextSeqNo(refunds, 'RF') → 'RF-0008'.
 */
export function nextSeqNo(rows = [], prefix, width = 4) {
  const re = new RegExp(`^${esc(prefix)}-(\\d+)$`)
  let max = 0
  for (const r of rows ?? []) {
    const m = re.exec(String(typeof r === 'string' ? r : r?.id))
    if (m) max = Math.max(max, Number(m[1]))
  }
  return `${prefix}-${String(max + 1).padStart(width, '0')}`
}
