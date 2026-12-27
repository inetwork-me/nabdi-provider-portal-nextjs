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

/**
 * A MultiSelect («العدة المطلوبة», «الفروع»): open it, tick one row that isn't ticked yet (never untick a prefilled one),
 * close it (Popover: Escape; Bottom Sheet: its apply button), then press Next if the step is still on screen.
 */
async function pickMulti({ page, target, rnd }) {
  const card = page.locator('[data-tour-card]:visible').first()
  const at = await card.getAttribute('data-tour-step')
  const trigger = target?.locator('[data-slot="multi-select"]').first()
  if (trigger && (await trigger.count())) {
    await trigger.click()
    await page.waitForTimeout(500)
    const rows = page.locator('[role=option]').locator('visible=true').filter({ has: page.locator('[data-state=unchecked]') })
    const n = await rows.count()
    if (n) await rows.nth(Number(rnd()) % n).click()
    await page.waitForTimeout(300)
    const apply = page.locator('[data-vaul-drawer] [data-slot=drawer-footer] button:not([data-variant=outline])').locator('visible=true')
    if (await apply.count()) await apply.first().click()
    else await page.keyboard.press('Escape')
    await page.waitForTimeout(400)
  }
  if ((await card.getAttribute('data-tour-step')) === at) {
    const next = card.getByRole('button', { name: NEXT })
    if ((await next.count()) && (await next.last().isEnabled())) await next.last().click().catch(() => {})
  }
}

export default {
  // change-log search: the first word of the first service on screen (a fixed piece can empty a filtered log).
  '$step:change-log:search': async ({ page, target, locale }) => {
    const input = target?.locator('input').first()
    const box = input && (await input.count()) ? input : target
    if (!box) return
    const name = ((await page.locator('main tbody tr td:nth-child(2)').first().textContent().catch(() => '')) ?? '').trim().split(/\s+/)[0]
    await box.fill('')
    await box.pressSequentially(name || (locale === 'ar' ? 'ال' : 'e'), { delay: 10 })
    await page.waitForTimeout(800)
    const next = page.locator('[data-tour-card]:visible').first().getByRole('button', { name: NEXT })
    if ((await next.count()) && (await next.last().isEnabled())) await next.last().click().catch(() => {})
  },
  // Search boxes: finance (invoice numbers) 'NB'; services catalogue / log, reviews: a short piece that matches many rows.
  '[data-slot="filter-bar"] input': ({ locale, url = '' }) => (/\/(ar|en)\/finance(\/|$)/.test(url.split('?')[0]) ? 'NB' : locale === 'ar' ? 'ال' : 'e'),
  'service-name': ({ locale, rnd }) => (locale === 'ar' ? `زيارة منزلية تجريبية ${rnd()}` : `Demo home visit ${rnd()}`),
  'service-name-other': ({ locale, rnd }) => (locale === 'ar' ? `Demo home visit ${rnd()}` : `زيارة منزلية تجريبية ${rnd()}`),
  '$step:detail-edit-price:price': newPrice,
  '$step:edit-request:price': newPrice,
  '$step:resend-declined:price': newPrice,
  '$step:add-home-service:kits': pickMulti,
  '$step:add-home-service:branches': pickMulti,
}
