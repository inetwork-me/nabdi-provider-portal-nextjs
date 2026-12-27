// Walker values + hints for the general tours. Format:
//   '<data-tour id or raw selector>': 'text' | ({ locale, rnd }) => 'text'   → what to type in that field (default: its
//                                                                              current value, else '10')
//   '$step:<tour key>:<step key>': async ({ page, target, locale, rnd }) => {}  → do the step yourself (the walker's
//                                                                              generic press / fill can't), then return

const vis = (l) => l.locator('visible=true')

export default {
  // Support ticket (help-faq, help-ticket; also settings contract-request): 10+ characters, no mobile / ID / email.
  'support-text': ({ locale }) => (locale === 'ar' ? 'الجدول ما يحفظ التعديل على ساعات الفرع' : 'The schedule does not save the branch hours change'),
  // Help search: type a word, then Enter (the form has no button).
  '$step:help-search:search': async ({ page, locale }) => {
    const field = vis(page.locator('[data-tour="help-search"] input')).first()
    if (!(await field.count())) return
    await field.fill(locale === 'ar' ? 'حجز' : 'booking')
    await field.press('Enter')
  },
  // Header search (≥ 1024 only; explained below): typing opens the command list.
  '$step:shell-search:type': async ({ page }) => {
    if (await vis(page.locator('[cmdk-item]')).count()) return
    const field = vis(page.locator('[data-tour="header-search"] input')).first()
    if (!(await field.count())) return
    await field.pressSequentially('help', { delay: 20 })
  },
}
