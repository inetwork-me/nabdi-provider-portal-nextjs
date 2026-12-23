/**
 * Notification preference vocabulary (Wave 6 §6.6). No imports: the seed scripts (plain node) read it too.
 */
export const PREF_CHANNELS = ['portal', 'sms', 'whatsapp', 'email']
export const PREF_GROUPS = [
  { key: 'bookings', events: ['newNabdiBooking', 'bookingChanged', 'noShow', 'offerAccepted', 'offerDeclined', 'offerExpired'] },
  { key: 'homeCare', events: ['visitLate', 'substituteAnswered', 'vehicleKitMissing', 'vehicleOutOfService', 'vehicleDocDue', 'visitOfferAccepted', 'visitOfferDeclined', 'visitOfferExpired'] },
  { key: 'finance', events: ['settlementPaid', 'refundRequest'] },
  { key: 'reviews', events: ['newReview', 'reportOutcome'] },
  { key: 'security', events: ['newDevice'] },
]
export const PREF_EVENTS = PREF_GROUPS.flatMap((g) => g.events)
/** Locked cells: always on, disabled (lockedNote). */
export const LOCKED = { newNabdiBooking: ['portal', 'sms'], newDevice: ['portal', 'sms'] }
/** The drawn matrix (C 2025:4511): 22 on (4 locked), 18 off. */
export const DEFAULT_PREFS = {
  newNabdiBooking: { portal: true, sms: true, whatsapp: true, email: true },
  bookingChanged: { portal: true, sms: false, whatsapp: true, email: false },
  noShow: { portal: true, sms: false, whatsapp: false, email: false },
  visitLate: { portal: true, sms: true, whatsapp: true, email: false },
  substituteAnswered: { portal: true, sms: false, whatsapp: true, email: false },
  // v1.2 (D11, not drawn): portal only by default.
  vehicleKitMissing: { portal: true, sms: false, whatsapp: false, email: false },
  vehicleOutOfService: { portal: true, sms: false, whatsapp: false, email: false },
  vehicleDocDue: { portal: true, sms: false, whatsapp: false, email: false },
  // v1.3 (not drawn in Settings): what the patient did with a suggested time; portal + WhatsApp like bookingChanged.
  offerAccepted: { portal: true, sms: false, whatsapp: true, email: false },
  offerDeclined: { portal: true, sms: false, whatsapp: true, email: false },
  offerExpired: { portal: true, sms: false, whatsapp: true, email: false },
  visitOfferAccepted: { portal: true, sms: false, whatsapp: true, email: false },
  visitOfferDeclined: { portal: true, sms: false, whatsapp: true, email: false },
  visitOfferExpired: { portal: true, sms: false, whatsapp: true, email: false },
  settlementPaid: { portal: true, sms: false, whatsapp: false, email: true },
  refundRequest: { portal: true, sms: true, whatsapp: false, email: true },
  newReview: { portal: true, sms: false, whatsapp: false, email: false },
  reportOutcome: { portal: true, sms: false, whatsapp: false, email: true },
  newDevice: { portal: true, sms: true, whatsapp: false, email: false },
}
