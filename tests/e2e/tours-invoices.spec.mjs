// Guided tours v2: «أرسل الفاتورة للمريض» (invoices) end to end from Help, as the front desk and the accountant.
// Opens the newest invoice and sends it through the Send-to-patient block (demo data), then resets the data.
import { test, expect } from '@playwright/test'
import { atStep, card, done, next, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

const SHOTS = process.env.PP_SHOTS
const snap = (page, info, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/invoices-${info.project.name}-${name}.png` }) : null)

async function startFromHelp(page, locale, role, key) {
  await page.goto(url(locale, '/help', role), { waitUntil: 'networkidle' })
  const row = page.locator(`[data-tour-row="${key}"] button`).last()
  await expect(async () => {
    if (!(await row.isVisible())) await page.getByRole('button', { name: /^(All tours|كل الجولات)/ }).click()
    await expect(row).toBeVisible({ timeout: 1500 })
  }).toPass({ timeout: 30000 })
  await row.click()
}

for (const [role, locale] of [['receptionist', 'ar'], ['receptionist', 'en'], ['accountant', 'ar']]) {
  test(`invoices as ${role} (${locale})`, async ({ page }, info) => {
    test.setTimeout(120000)
    await startFromHelp(page, locale, role, 'invoices')

    // The row is a link: the tour waits for the invoice page.
    await atStep(page, 'invoices', 'open')
    await waiting(page)
    await snap(page, info, `${locale}-${role}-1-first`)
    await page.locator('[data-tour="invoice-row"]:visible').first().click()
    await expect(page).toHaveURL(/\/finance\/invoices\/INV-/)

    await atStep(page, 'invoices', 'channels')
    const sends = page.locator('[data-slot="send-to-patient"] [data-slot="button"]')
    await expect(sends).toBeEnabled()
    await next(page)

    await atStep(page, 'invoices', 'send')
    await waiting(page)
    await snap(page, info, `${locale}-${role}-2-waiting`)
    await sends.click()

    await done(page)
    await expect(page.getByText(locale === 'ar' ? 'انرسلت الفاتورة' : 'Invoice sent').first()).toBeVisible()
    await snap(page, info, `${locale}-${role}-4-done`)
    await expect(card(page)).toContainText(locale === 'ar' ? 'كفو! خلّصت الجولة' : 'Nice! Tour finished')
  })
}
