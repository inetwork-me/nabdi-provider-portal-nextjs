// v1.2 tour 34 «غيّر مركبة الزيارة» (vehicle-change) end to end as the coordinator, from Help: the visit missing a kit
// (NB-HV-4826, IV kit flagged on HC-04) → coverage popover → «غيّر المركبة» → HC-01 → «انقلها» → «مغطّاة». Resets the data.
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
  test(`vehicle-change (${locale})`, async ({ page }) => {
    await startTour(page, locale, 'coordinator', 'vehicle-change')

    await atStep(page, 'vehicle-change', 'gap')
    await expect(page).toHaveURL(/\/home-care\/visits\/?(\?|$)/)
    const gap = page.locator('[data-tour="visit-coverage"][data-state="missing"]:visible').first()
    await expect(gap).toHaveAttribute('data-visit', 'NB-HV-4826')
    await gap.click()

    await atStep(page, 'vehicle-change', 'checks')
    await expect(page.locator('[data-tour="coverage-popover"]:visible').first()).toBeVisible()
    await next(page)

    await atStep(page, 'vehicle-change', 'change')
    await page.locator('[data-tour="coverage-change-vehicle"]:visible').first().click()

    await atStep(page, 'vehicle-change', 'pick')
    const option = page.locator('[data-tour="change-vehicle-option"]:visible').first()
    await expect(option).toBeVisible()
    await option.click()
    // HC-01 comes preselected in the dialog: a click that changes nothing leaves the input step waiting for «التالي».
    await page.waitForTimeout(600)
    if ((await page.locator('[data-tour-card]').getAttribute('data-tour-step')) === 'vehicle-change:pick') await next(page)

    await atStep(page, 'vehicle-change', 'move')
    await page.locator('[data-tour="change-vehicle-submit"]:visible').first().click()

    await atStep(page, 'vehicle-change', 'covered')
    await expect(page.locator('[data-tour="visit-coverage"][data-visit="NB-HV-4826"]:visible').first()).toHaveAttribute('data-state', 'covered')
    await next(page)
    await done(page)
  })
}
