// Walker values + hints for the services tours. Format:
//   '<data-tour id or raw selector>': 'text' | ({ locale, rnd }) => 'text'   → what to type in that field (default: its
//                                                                              current value, else '10')
//   '$step:<tour key>:<step key>': async ({ page, target, locale, rnd }) => {}  → do the step yourself (the walker's
//                                                                              generic press / fill can't), then return

const NEXT = /^(التالي|Next)$/

/** Edit price: a new price 5 % above the current one (inside the 15 % band, so it applies at once). */
async function newPrice({ page, target }) {
  const card = page.locator('[data-tour-card]:visible').first()
  const at = await card.getAttribute('data-tour-step')
  const input = target?.locator('input').first()
  if (!input || !(await input.count())) return
  const cur = Number((await input.inputValue()).replace(/[^\d.]/g, '')) || 100
  await input.fill('')
  await input.pressSequentially(String(Math.round(cur * 1.05)), { delay: 10 })
  await page.waitForTimeout(300)
  if ((await card.getAttribute('data-tour-step')) === at) {
    const next = card.getByRole('button', { name: NEXT })
    if ((await next.count()) && (await next.last().isEnabled())) await next.last().click().catch(() => {})
  }
}

export default {
  // Search boxes (services catalogue / log, reviews): a short piece that matches many rows in both languages.
  '[data-slot="filter-bar"] input': ({ locale }) => (locale === 'ar' ? 'ال' : 'e'),
  'service-name': ({ locale, rnd }) => (locale === 'ar' ? `زيارة منزلية تجريبية ${rnd()}` : `Demo home visit ${rnd()}`),
  'service-name-other': ({ locale, rnd }) => (locale === 'ar' ? `Demo home visit ${rnd()}` : `زيارة منزلية تجريبية ${rnd()}`),
  '$step:detail-edit-price:price': newPrice,
}
