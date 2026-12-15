// Guided tours v2: «جداول الطاقم والمناوبات» (staff-schedules) end to end, as the admin, from Help «كل الجولات».
// Adds a shift on the first «راحة» cell, then resets the data. TOURS_SHOTS=<folder> saves screenshots.
import { test, expect } from '@playwright/test'
import { atStep, done, next, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

async function start(page, locale, role) {
  await page.goto(url(locale, '/help', role), { waitUntil: 'networkidle' })
  const row = page.locator(`[data-tour-row="${TOUR}"] button`).last()
  await expect(async () => {
    if (!(await row.isVisible())) await page.getByRole('button', { name: /^(All tours|كل الجولات)/ }).click()
    await expect(row).toBeVisible({ timeout: 1500 })
  }).toPass({ timeout: 30000 })
  await row.click()
}
const shot = (page, info, locale, name) =>
  process.env.TOURS_SHOTS ? page.screenshot({ path: `${process.env.TOURS_SHOTS}/${TOUR}-${locale}-${info.project.name}-${name}.png` }) : null

const TOUR = 'staff-schedules'
const OFF = '[data-slot="staff-week-grid"] button[data-kind="off"]'

for (const locale of ['ar', 'en']) {
  test(`${TOUR} (${locale})`, async ({ page }, info) => {
    test.setTimeout(120000)
    await start(page, locale, 'admin')

    await atStep(page, TOUR, 'grid')
    await expect(page).toHaveURL(/\/schedule\/staff/)
    // count() doesn't wait: let the grid rows load first.
    await expect(page.locator(OFF).first()).toBeVisible()
    const offBefore = await page.locator(OFF).count()
    await shot(page, info, locale, '1-first')
    await next(page)

    await atStep(page, TOUR, 'off')
    await waiting(page)
    await shot(page, info, locale, '2-waiting')
    await page.locator(`${OFF}:visible`).first().click()

    await atStep(page, TOUR, 'type')
    await page.locator('[data-tour="shift-type"] [role="radio"]').first().click()

    await atStep(page, TOUR, 'save')
    await page.locator('[data-tour="shift-save"]').click()

    await atStep(page, TOUR, 'copy')
    // A shift that clashes with another branch opens Resolve conflict: close it and carry on.
    if (await page.locator('[data-tour="conflict-options"]').isVisible()) await page.keyboard.press('Escape')
    await shot(page, info, locale, '3-last')
    await next(page)
    await done(page)
    await shot(page, info, locale, '4-done')

    await page.goto(url(locale, '/schedule/staff'))
    await expect(page.locator(OFF).first()).toBeVisible()
    await expect(page.locator(OFF)).toHaveCount(offBefore - 1)
  })
}
