// v1.2 tour 35 «فحص العدة» (vehicle-kit-check) end to end, from Help: HC-01 detail (:vehicle token) → «فحص العدة» → tick
// → «الشنطة كاملة» → «آخر فحص» (admin); the field user (Mona) runs it on her own vehicle and reports a missing item
// («فيه شي ناقص» → note → «بلّغ عن النقص»). Resets the data.
import { test, expect } from '@playwright/test'
import { atStep, done, next, resetData, url } from './tour-helpers.mjs'

async function startTour(page, locale, role, key) {
  await page.goto(url(locale, '/help', role), { waitUntil: 'networkidle' })
  const row = page.locator(`[data-tour-row="${key}"] button`).last()
  await expect(async () => {
    if (!(await row.isVisible())) await page.getByRole('button', { name: /^(All tours|كل الجولات)/ }).click()
    await expect(row).toBeVisible({ timeout: 1500 })
  }).toPass({ timeout: 30000 })
  await row.click()
}

test.setTimeout(240000)
test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

for (const locale of ['ar', 'en']) {
  for (const role of ['admin', 'field']) {
    test(`vehicle-kit-check (${locale}, ${role})`, async ({ page }) => {
      await startTour(page, locale, role, 'vehicle-kit-check')

      await atStep(page, 'vehicle-kit-check', 'kits')
      await expect(page).toHaveURL(/\/home-care\/vehicles\/HC-01\/?(\?|$)/)
      const lastBefore = await page.locator('[data-tour="vehicle-kit-last"]:visible').first().innerText()
      await next(page)

      await atStep(page, 'vehicle-kit-check', 'open')
      await page.locator('[data-tour="page-primary"]:visible').first().click()

      await atStep(page, 'vehicle-kit-check', 'list')
      await expect(page.locator('[data-tour="kit-check-list"]:visible')).toBeVisible()
      await next(page)

      await atStep(page, 'vehicle-kit-check', 'flag')
      if (role === 'field') {
        // «فيه شي ناقص» opens the note (unticking a kit also flags, and swaps this button for «رجوع»).
        await page.locator('[data-tour="kit-check-flag"]:visible').first().click()
      }
      await next(page)

      if (role === 'field') {
        await atStep(page, 'vehicle-kit-check', 'note')
        await page.locator('[data-tour="kit-check-list"] [role="checkbox"][data-state="checked"]:visible').first().click()
        await page.locator('[data-tour="kit-check-note"] textarea:visible, textarea[data-tour="kit-check-note"]:visible').first().fill(locale === 'ar' ? 'المحاليل خلصت' : 'Out of IV bags')
        await next(page)
      }

      await atStep(page, 'vehicle-kit-check', 'submit')
      await page.locator('[data-tour="kit-check-submit"]:visible').first().click()

      await atStep(page, 'vehicle-kit-check', 'last')
      await expect(page.locator('[data-tour="vehicle-kit-last"]:visible').first()).not.toHaveText(lastBefore)
      await next(page)
      await done(page)
    })
  }
}
