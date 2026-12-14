/**
 * The portal's clocks (brief §6c, §6e). All take ISO datetimes (with offset) or ms and a `now` (ms | ISO) so the demo
 * stays deterministic (no Date.now() in business logic — pass the demo clock in).
 */
const MIN = 60 * 1000
const ms = (t) => (typeof t === 'number' ? t : new Date(t).getTime())

export const WINDOWS = {
  replyMin: 15, //   new Nabdi request: accept / decline within 15 min, else cancelled + offered to another provider
  noShowAfterMin: 15, // No-show button appears 15 min after the appointment time
  paymentCodeMin: 10, // pay-at-clinic QR code validity
  reviewReplyHours: 48, // reply window on a patient review
}

/** Deadline (ms) to answer a new Nabdi request created at `createdAt`. */
export const replyDeadline = (createdAt) => ms(createdAt) + WINDOWS.replyMin * MIN

/** Seconds left to reply (≥ 0). */
export const replySecondsLeft = (createdAt, now) => Math.max(0, Math.round((replyDeadline(createdAt) - ms(now)) / 1000))

/** 'open' | 'expired' — an expired request is cancelled, offered to another provider and lowers the acceptance rate. */
export const replyState = (createdAt, now) => (ms(now) >= replyDeadline(createdAt) ? 'expired' : 'open')

/** When the No-show action becomes available for an appointment starting at `startsAt`. */
export const noShowAvailableAt = (startsAt) => ms(startsAt) + WINDOWS.noShowAfterMin * MIN

/** True once 15 min have passed since the appointment time and the patient hasn't checked in. */
export const canMarkNoShow = ({ startsAt, checkedInAt }, now) => !checkedInAt && ms(now) >= noShowAvailableAt(startsAt)

/** Pay-at-clinic code expiry (ms). */
export const paymentCodeExpiry = (issuedAt) => ms(issuedAt) + WINDOWS.paymentCodeMin * MIN
export const paymentCodeExpired = (issuedAt, now) => ms(now) >= paymentCodeExpiry(issuedAt)

/** Hours left to reply to a review (rounded down, ≥ 0): «باقي 43 ساعة للرد». */
export const reviewReplyHoursLeft = (postedAt, now) =>
  Math.max(0, Math.floor((ms(postedAt) + WINDOWS.reviewReplyHours * 60 * MIN - ms(now)) / (60 * MIN)))
