/**
 * Services & prices rules (brief §6d, Services 2017:54 / Service detail 2020:2285).
 * - A price change up to 15% applies at once to NEW bookings.
 * - Above 15%, and every new service, goes to Nabdi review (reply within 2 working days).
 * - Booked appointments keep the price they were booked at.
 * Every change goes to the change log.
 */
export const PRICE_CHANGE_LIMIT = 0.15

/** Allowed range for the price at once: 250.00 → 212.50 … 287.50 (halalas, rounded to the halala). */
export function allowedRange(currentHalalas, limit = PRICE_CHANGE_LIMIT) {
  // Round inward so a bound never exceeds 15% (199.99 → max 229.98, not 229.99 = 15.0008%).
  const snap = (x) => Math.round(x * 1e6) / 1e6 // 25000 × 1.15 = 28749.999… in floats
  return { min: Math.ceil(snap(currentHalalas * (1 - limit))), max: Math.floor(snap(currentHalalas * (1 + limit))) }
}

/** Change in percent (signed, one decimal): 350.00 → 450.00 = 28.6. */
export const changePercent = (fromHalalas, toHalalas) => Math.round(((toHalalas - fromHalalas) / fromHalalas) * 1000) / 10

/**
 * 'apply' (live now for new bookings) | 'review' (Nabdi review) | 'none' (no change).
 * isNew: a new service always goes to review.
 */
export function priceChangeDecision(fromHalalas, toHalalas, { isNew = false, limit = PRICE_CHANGE_LIMIT } = {}) {
  if (isNew) return 'review'
  if (toHalalas === fromHalalas) return 'none'
  const { min, max } = allowedRange(fromHalalas, limit)
  return toHalalas >= min && toHalalas <= max ? 'apply' : 'review'
}

/** The price a booking pays: the price stored on the booking when it was made, never the current list price. */
export const bookingPrice = (booking) => booking.priceHalalas

/** Case plan line price must stay inside the range drawn under the field («المسموح من 160 إلى 200»). */
export const withinPlanRange = (priceHalalas, { min, max }) => priceHalalas >= min && priceHalalas <= max
