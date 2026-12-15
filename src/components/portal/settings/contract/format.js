// Contract formatting (client and server safe, no hooks): rate text, stored Hijri dates, the 5 commission rows.
import { formatHijri, fromHijri } from '@/lib/dates'

/** 0.025 → "2.5" (Latin digits; the message adds % and the LRM). */
export const rateText = (r) => String(Math.round((r ?? 0) * 1000) / 10)

/** '1447-01-01' (stored Hijri) → «1 محرم 1447» / "1 Muharram 1447". */
export function hijriText(h, locale) {
  if (!h) return '—'
  const [y, m, d] = h.split('-').map(Number)
  return formatHijri(fromHijri(y, m, d), locale)
}

/** The 5 drawn rows, in order, with the rate each one reads from the contract (S8: never hard-coded). */
export const commissionRows = (rates) => [
  { key: 'nabdi', rate: rates.commission.nabdi },
  { key: 'payAtClinic', rate: rates.nabdiPayAtClinic },
  { key: 'website', rate: rates.commission.online },
  { key: 'walkIn', rate: rates.commission.walkin },
  { key: 'fee', rate: rates.paymentFee },
]
