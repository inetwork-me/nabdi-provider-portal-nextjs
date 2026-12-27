// Walker values + hints for the finance tours. Format:
//   '<data-tour id or raw selector>': 'text' | ({ locale, rnd }) => 'text'   → what to type in that field (default: its
//                                                                              current value, else '10')
//   '$step:<tour key>:<step key>': async ({ page, target, locale, rnd }) => {}  → do the step yourself (the walker's
//                                                                              generic press / fill can't), then return
const vis = (l) => l.locator('visible=true')
const NEXT = /^(التالي|خلّصت|Next|Finish)$/

export default {
  // Full refund: the dialog's kind can open on «جزء من المبلغ» (an invoice already partly refunded); pick «المبلغ كامل»
  // (the second radio), then Next.
  '$step:refund-full-row:kind': async ({ page }) => {
    const full = vis(page.locator('[data-tour="refund-kind"] [role=radio]')).nth(1)
    // No dialog (the invoice has nothing left to refund: «استرداد» is disabled): close the menu like a user would (its ⋯
    // again; Escape would also end the tour); the runner then explains the dialog's steps.
    if (!(await full.count())) {
      if (await vis(page.locator('[role=menu]')).count()) await vis(page.locator('[data-tour="invoice-more"]')).first().click({ force: true }).catch(() => {})
      return
    }
    if ((await full.getAttribute('data-state')) !== 'checked') return void (await full.click())
    const next = page.locator('[data-tour-card]:visible').first().getByRole('button', { name: NEXT })
    if (await next.count()) await next.last().click()
  },
  // Invoices search (FilterBar field) and the refund decline message to the patient.
  '[data-slot="filter-bar"] input': 'NB',
  'decline-message': ({ locale }) => (locale === 'ar' ? 'الجلسة انقدمت كاملة، فما نقدر نرجع المبلغ.' : 'The session was given in full, so we can\'t refund it.'),
}
