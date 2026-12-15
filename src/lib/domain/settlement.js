import { addDays, parseISO } from '@/lib/dates'
import { riyadhIso } from './pause'

/**
 * Weekly settlement (brief §6b, Finance 2003:54): the week runs Sunday → Saturday, closes Saturday 11:59 PM
 * (Riyadh), and is paid the next Sunday. Amounts for upcoming sessions are HELD until the patient confirms the
 * session with their 6-digit code. Pure functions on ISO dates ("YYYY-MM-DD").
 */

/** The Riyadh calendar date of a date or datetime (`2026-12-12T21:30:00Z` is already Sunday 13 Dec in Riyadh). */
export const riyadhDate = (iso) => (iso.length > 10 ? riyadhIso(Date.parse(iso)).slice(0, 10) : iso)

/** 0 = Sunday … 6 = Saturday (Riyadh). */
export const weekday = (iso) => parseISO(riyadhDate(iso)).getUTCDay()

/** Sunday that starts the week containing `iso` (weeks start on Sunday everywhere in the portal). */
export const weekStart = (iso) => addDays(riyadhDate(iso), -weekday(iso))

/** { start (Sun), end (Sat), closesAt (Sat 23:59 Riyadh, ISO with +03:00), payday (next Sun) } for the week of `iso`. */
export function settlementWeek(iso) {
  const start = weekStart(iso)
  const end = addDays(start, 6)
  return { start, end, closesAt: `${end}T23:59:00+03:00`, payday: addDays(start, 7) }
}

/** The week paid on `iso` when it is a Sunday (payday), else null. Demo today Sun 4 Rajab pays 6–12 Dec 2026. */
export function weekPaidOn(iso) {
  if (weekday(iso) !== 0) return null
  return settlementWeek(addDays(iso, -7))
}

/** The 7 ISO dates Sunday → Saturday of the week of `iso`. */
export const weekDays = (iso) => Array.from({ length: 7 }, (_, i) => addDays(weekStart(iso), i))

/**
 * Settlement totals in halalas: sessions value − Nabdi commission − its VAT − payment fees − their VAT − refunds = net
 * (v1.1 §6a.1: 15% VAT on the commission and on the fee, own rows).
 * Worked example (brief §6b + VAT): 21,560.00 − 2,156.00 − 323.40 − 539.00 − 80.85 − 320.00 = 18,140.75.
 */
export function settlementNet({ gross, commission, commissionVat = 0, paymentFee, paymentFeeVat = 0, refunds = 0 }) {
  return { gross, commission, commissionVat, paymentFee, paymentFeeVat, refunds, net: gross - commission - commissionVat - paymentFee - paymentFeeVat - refunds }
}

/**
 * Session amount status for the settlement: 'held' until the patient confirms the session with the code,
 * then 'due' in the week the confirmation falls in.
 */
export function sessionStatus({ confirmedAt }) {
  return confirmedAt ? 'due' : 'held'
}
