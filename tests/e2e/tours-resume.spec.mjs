// Guided tours v2 · a running tour survives a reload (the server's run id matches the tab's), and «كمّل» in Help
// carries on from the step it is on instead of starting again (review fixes). Uses new-booking as the front desk.
import { test, expect } from '@playwright/test'
import { atStep, resetData, url } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

const TOUR = 'new-booking'
const rowButton = (page) => page.locator(`[data-tour-row="${TOUR}"] button`).last()
async function showRow(page) {
  await expect(async () => {
    if (!(await rowButton(page).isVisible())) await page.getByRole('button', { name: /^(All tours|كل الجولات)/ }).click()
    await expect(rowButton(page)).toBeVisible({ timeout: 1500 })
  }).toPass({ timeout: 30000 })
}

for (const locale of ['ar', 'en']) {
  test(`${TOUR}: reload keeps the step, «كمّل» resumes (${locale})`, async ({ page }) => {
    test.setTimeout(90000)
    await page.goto(url(locale, '/help', 'receptionist'), { waitUntil: 'networkidle' })
    await showRow(page)
    await rowButton(page).click()

    await atStep(page, TOUR, 'new')
    await page.locator('[data-tour="page-primary"][href*="/bookings/new"]:visible').first().click()
    await expect(page).toHaveURL(/\/bookings\/new/)
    await atStep(page, TOUR, 'patient')

    await page.reload({ waitUntil: 'networkidle' })
    await atStep(page, TOUR, 'patient')

    await page.goto(url(locale, '/help'), { waitUntil: 'networkidle' })
    await showRow(page)
    await expect(rowButton(page)).toHaveText(locale === 'ar' ? 'كمّل' : /^(Resume|Continue)$/)
    await rowButton(page).click()
    await expect(page).toHaveURL(/\/bookings\/new/)
    await atStep(page, TOUR, 'patient')
  })
}
