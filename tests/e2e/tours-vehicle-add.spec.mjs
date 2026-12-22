// v1.2 tour 33 «أضف مركبة» (vehicle-add) end to end as the admin, from Help: Vehicles tab → «أضف مركبة» → plate letters
// + number (Latin preview fills itself) → services → kits → insurance date → «أضف المركبة» → the new vehicle. Resets the data.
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
const stepOf = (page) => page.locator('[data-tour-card]').getAttribute('data-tour-step')

test.setTimeout(240000)
test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

for (const locale of ['ar', 'en']) {
  test(`vehicle-add (${locale})`, async ({ page }) => {
    await startTour(page, locale, 'admin', 'vehicle-add')

    await atStep(page, 'vehicle-add', 'vehicles')
    await expect(page).toHaveURL(/\/home-care\/vehicles\/?(\?|$)/)
    await next(page)

    await atStep(page, 'vehicle-add', 'add')
    await page.locator('[data-tour="page-primary"]:visible').first().click()

    await atStep(page, 'vehicle-add', 'letters')
    await page.locator('[data-tour="vehicle-plate-letters"]:visible').fill('ص ع د')
    await next(page)

    await atStep(page, 'vehicle-add', 'number')
    await page.locator('[data-tour="vehicle-plate-number"]:visible').fill('3361')
    await next(page)

    await atStep(page, 'vehicle-add', 'preview')
    await expect(page.locator('[data-tour="vehicle-plate-preview"]:visible')).toContainText('3361')
    await next(page)

    await atStep(page, 'vehicle-add', 'services')
    await page.locator('[data-tour="vehicle-services"] [role="combobox"]:visible').click()
    const opt = page.locator('[cmdk-item]:visible').first()
    await opt.click()
    if (locale && (await page.locator('[data-slot="drawer-content"]:visible').count())) await page.getByRole('button', { name: /اعتمد|Apply/ }).click()
    else await page.keyboard.press('Escape')
    await page.waitForTimeout(500)
    if ((await stepOf(page)) === 'vehicle-add:services') await next(page)

    await atStep(page, 'vehicle-add', 'kits')
    await page.locator('[data-tour="vehicle-kits"] [role="checkbox"]:visible').first().click()
    await next(page)

    await atStep(page, 'vehicle-add', 'insurance')
    await next(page)

    await atStep(page, 'vehicle-add', 'save')
    await page.locator('[data-tour="vehicle-save"]:visible').click()

    await atStep(page, 'vehicle-add', 'added')
    // The next free code on the seed is HC-06; its row / card links to its page.
    await expect(page.locator('a[href*="/home-care/vehicles/HC-06"]:visible').first()).toBeVisible({ timeout: 20000 })
    await next(page)
    await done(page)
  })
}
