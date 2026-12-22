// Guided tours v2 pilot: «أول يوم في البوابة» (firstDay) end to end, started from «جولة سريعة» in the account menu.
import { test, expect } from '@playwright/test'
import { atStep, card, done, next, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

const QUICK = { ar: 'جولة سريعة', en: 'Quick tour' }
const HELP = { ar: 'المساعدة', en: 'Help' }

for (const locale of ['ar', 'en']) {
  test(`firstDay from the account menu (${locale})`, async ({ page }) => {
    await page.goto(url(locale, '/', 'admin'), { waitUntil: 'networkidle' })
    // The header avatar (the sidebar card opens the same menu). Retried until the page is hydrated.
    const quick = page.getByRole('menuitem', { name: QUICK[locale] })
    await expect(async () => {
      if (!(await quick.isVisible())) await page.locator('header [data-tour="user-menu"]').click()
      await expect(quick).toBeVisible({ timeout: 1000 })
    }).toPass({ timeout: 20000 })
    // The Dashboard lists the role's suggested tours in a sub-menu.
    await quick.click()
    await page.locator('[data-quick-tour="firstDay"]').click()

    await atStep(page, 'firstDay', 'nav')
    await next(page)

    await atStep(page, 'firstDay', 'branch')
    await waiting(page)
    await page.locator('[data-tour="branch-switcher"]:visible').first().click()
    // The branch list is open: the tour steps aside to a pill until it closes (Esc closes the list, not the tour).
    await expect(card(page)).toHaveAttribute('data-tour-card', 'pill')
    await page.keyboard.press('Escape')

    await atStep(page, 'firstDay', 'status')
    await expect(card(page)).toHaveAttribute('data-tour-card', 'active')
    await next(page)

    await atStep(page, 'firstDay', 'bell')
    await page.locator('[data-tour="notifications-bell"]:visible').first().click()
    await expect(page).toHaveURL(/\/notifications/)

    await atStep(page, 'firstDay', 'account')
    // Either user-menu trigger counts (the sidebar card is ringed; the dev tools badge can sit on it in LTR).
    await page.locator('header [data-tour="user-menu"]').click()

    await atStep(page, 'firstDay', 'help')
    await page.getByRole('menuitem', { name: HELP[locale] }).click()
    await expect(page).toHaveURL(/\/help/)

    await atStep(page, 'firstDay', 'tours')
    await expect(card(page)).toHaveAttribute('data-tour-card', 'active')
    await next(page)
    await done(page)
    await expect(card(page)).toContainText(locale === 'ar' ? 'كفو! خلّصت الجولة' : 'Nice! Tour finished')
  })
}
