// Deep-link focus params (Wave 6 Q38): a notification / Help / Dashboard link lands on its item, e.g.
// /bookings?request=NB-B-4821, /reviews?tab=awaiting&review=RV-1047, /finance/payments?request=RQ-0001.
// Pure (server- and client-safe); the client hook is src/hooks/use-focus-param.js.

/** The highlight of a focused item: the DS focus ring token (2 px ring + offset), as a static class string. */
export const FOCUS_RING = 'ring-2 ring-ring ring-offset-2 ring-offset-background'

/** `value` when it names one of `ids` (only items on the page can take focus), else null. */
export function focusTarget(value, ids = []) {
  if (typeof value !== 'string' || !value || value.length > 60) return null
  return ids.includes(value) ? value : null
}
