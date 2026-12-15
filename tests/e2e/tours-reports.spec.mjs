// Guided tours v2: «حمّل كشف أو تقرير» (reports) end to end from Help, as the accountant and the admin.
// Downloads the monthly statement as PDF (opens the print view in a new tab). Writes nothing.
import { test, expect } from '@playwright/test'
import { atStep, card, done, next, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

const SHOTS = process.env.PP_SHOTS
const snap = (page, info, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/reports-${info.project.name}-${name}.png` }) : null)

async function startFromHelp(page, locale, role, key) {
  await page.goto(url(locale, '/help', role), { waitUntil: 'networkidle' })
  const row = page.locator(`[data-tour-row="${key}"] button`).last()
  await expect(async () => {
    if (!(await row.isVisible())) await page.getByRole('button', { name: /^(All tours|كل الجولات)/ }).click()
    await expect(row).toBeVisible({ timeout: 1500 })
  }).toPass({ timeout: 30000 })
  await row.click()
}

for (const [role, locale] of [['accountant', 'ar'], ['accountant', 'en'], ['admin', 'ar']]) {
  test(`reports as ${role} (${locale})`, async ({ page, context }, info) => {
    test.setTimeout(120000)
    await startFromHelp(page, locale, role, 'reports')

    await atStep(page, 'reports', 'docs')
    await expect(page).toHaveURL(/\/finance\/statements/)
    await snap(page, info, `${locale}-${role}-1-first`)
    await next(page)

    await atStep(page, 'reports', 'channels')
    await next(page)

    await atStep(page, 'reports', 'export')
    await waiting(page)
    await snap(page, info, `${locale}-${role}-2-waiting`)
    await page.locator('[data-tour="page-primary"]:visible').first().click()

    // The type is prefilled (monthly): Next keeps it.
    await atStep(page, 'reports', 'type')
    await expect(page.locator('[data-tour="statement-type"]')).toBeVisible()
    await next(page)

    await atStep(page, 'reports', 'format')
    await next(page)

    await atStep(page, 'reports', 'download')
    await waiting(page)
    await snap(page, info, `${locale}-${role}-3-last`)
    const popup = context.waitForEvent('page').catch(() => null)
    await page.locator('[data-tour="statement-submit"]').click()
    const tab = await popup
    await tab?.close()

    await done(page)
    await snap(page, info, `${locale}-${role}-4-done`)
    await expect(card(page)).toContainText(locale === 'ar' ? 'كفو! خلّصت الجولة' : 'Nice! Tour finished')
  })
}
