// Guided tours v2: «بلّغ عن تقييم» (report-review) end to end: reports the first review to Nabdi for real and opens
// «المُبلّغ عنها». Admin only (AR + EN).
import { test, expect } from '@playwright/test'
import { atStep, card, done, next, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

async function startTour(page, locale, role, key) {
  await page.goto(url(locale, '/help', role), { waitUntil: 'networkidle' })
  const row = page.locator(`[data-tour-row="${key}"] button`).last()
  await expect(async () => {
    if (!(await row.isVisible())) await page.getByRole('button', { name: /^(All tours|كل الجولات)/ }).click()
    await expect(row).toBeVisible({ timeout: 1500 })
  }).toPass({ timeout: 30000 })
  await row.click()
}
const noNext = (page) => expect(card(page).locator('button').filter({ hasText: /^(التالي|Next)$/ })).toHaveCount(0)

const shot = (page, info, name) => (process.env.TOURS_SHOTS ? page.screenshot({ path: `${process.env.TOURS_SHOTS}/report-review-${name}-${info.project.name}.png` }) : null)

for (const locale of ['ar', 'en']) {
  test(`report-review (${locale}, admin)`, async ({ page }, info) => {
    test.setTimeout(90000)
    await startTour(page, locale, 'admin', 'report-review')

    await atStep(page, 'report-review', 'review')
    await expect(page).toHaveURL(/\/reviews\/?(\?|$)/)
    const id = await page.locator('[data-tour="review-card"]').getAttribute('data-review')
    await shot(page, info, `${locale}-1-first`)
    await next(page)

    await atStep(page, 'report-review', 'report')
    await waiting(page)
    await noNext(page)
    await shot(page, info, `${locale}-2-waiting`)
    await page.locator('[data-tour="review-report"]').click()

    await atStep(page, 'report-review', 'reason')
    await page.locator('[data-tour="report-reason"] [role="radio"]').nth(1).click()
    await next(page)
    await atStep(page, 'report-review', 'send')
    await page.locator('[data-tour="report-send"]').click()

    await atStep(page, 'report-review', 'reported')
    await shot(page, info, `${locale}-3-last`)
    await page.locator('[data-tour="tab-reported"]:visible').first().click()
    await expect(page).toHaveURL(/tab=reported/)
    await done(page)
    await expect(page.locator(`[data-review="${id}"]`)).toBeVisible()
    await shot(page, info, `${locale}-4-done`)
  })
}
