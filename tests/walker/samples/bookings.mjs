// Walker values + hints for the bookings tours. Format:
//   '<data-tour id or raw selector>': 'text' | ({ locale, rnd }) => 'text'   → what to type in that field (default: its
//                                                                              current value, else '10')
//   '$step:<tour key>:<step key>': async ({ page, target, locale, rnd }) => {}  → do the step yourself (the walker's
//                                                                              generic press / fill can't), then return

/** A 6-digit code box (DS OtpField: one input under the slots): type the demo code, then the card's Next. */
const typeCode = (code) => async ({ page, target }) => {
  const field = target?.locator('input').first()
  if (field && (await field.count())) {
    if ((await field.inputValue()) !== code) {
      await field.fill('')
      await field.pressSequentially(code, { delay: 20 })
      await page.waitForTimeout(250)
    }
  }
  const next = page.locator('[data-tour-card]:visible').first().getByRole('button', { name: /^(التالي|Next)$/ })
  if (await next.count()) await next.last().click({ timeout: 4000 }).catch(() => {})
}

export default {
  // List search (list-filters): part of a booking number, so the list keeps rows in both languages.
  '[data-slot="filter-bar"] input[type="search"]': 'NB-B-45',
  // New booking patient search (new-booking-search): Ghada Al-Shammari on the demo data.
  'booking-patient-search': ({ locale }) => (locale === 'ar' ? 'غادة' : 'Ghada'),
  'booking-note': ({ locale }) => (locale === 'ar' ? 'المريض يفضّل الصباح' : 'Prefers mornings'),
  'cancel-note': ({ locale }) => (locale === 'ar' ? 'نعتذر منك، الطبيب عنده ظرف' : 'Sorry, the doctor has an emergency'),
  // Demo codes the copy names: Dana Al-Faifi's booking code (today 5:00 PM) and Rahaf Al-Sulami's Nabdi code (in session).
  '$step:checkin-by-code:code': typeCode('670542'),
  '$step:open-case-code:code': typeCode('850529'),
  // The «ألغِ الموعد» choice row is wider than its label: a press at its centre lands on empty space, so press its radio
  // (what a user clicks).
  '$step:cancel-refund:choose': async ({ target }) => {
    const radio = target?.locator('[role="radio"]').first()
    if (radio && (await radio.count())) await radio.click({ timeout: 4000 }).catch(() => {})
  },
}
