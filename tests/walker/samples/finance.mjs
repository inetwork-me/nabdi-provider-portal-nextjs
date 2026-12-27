// Walker values + hints for the finance tours. Format:
//   '<data-tour id or raw selector>': 'text' | ({ locale, rnd }) => 'text'   → what to type in that field (default: its
//                                                                              current value, else '10')
//   '$step:<tour key>:<step key>': async ({ page, target, locale, rnd }) => {}  → do the step yourself (the walker's
//                                                                              generic press / fill can't), then return
export default {
  // Invoices search (FilterBar field) and the refund decline message to the patient.
  '[data-slot="filter-bar"] input': 'NB',
  'decline-message': ({ locale }) => (locale === 'ar' ? 'الجلسة انقدمت كاملة، فما نقدر نرجع المبلغ.' : 'The session was given in full, so we can\'t refund it.'),
}
