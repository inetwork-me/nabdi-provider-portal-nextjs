// Guided tours v2: «طلبات الاسترداد» (refund) end to end from Help, as the accountant and the admin.
// Approves the waiting refund request and refunds 50 SAR of the newest invoice (demo data), then resets the data.
import { test, expect } from '@playwright/test'
import { atStep, card, done, next, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

const SHOTS = process.env.PP_SHOTS
const snap = (page, info, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/refund-${info.project.name}-${name}.png` }) : null)

async function startFromHelp(page, locale, role, key) {
  await page.goto(url(locale, '/help', role), { waitUntil: 'networkidle' })
  const row = page.locator(`[data-tour-row="${key}"] button`).last()
  await expect(async () => {
    if (!(await row.isVisible())) await page.getByRole('button', { name: /^(All tours|كل الجولات)/ }).click()
    await expect(row).toBeVisible({ timeout: 1500 })
  }).toPass({ timeout: 30000 })
  await row.click()
}

for (const [role, locale] of [['accountant', 'ar'], ['accountant', 'en'], ['admin', 'en']]) {
  test(`refund as ${role} (${locale})`, async ({ page }, info) => {
    test.setTimeout(150000)
    await startFromHelp(page, locale, role, 'refund')

    await atStep(page, 'refund', 'requests')
    await expect(page).toHaveURL(/\/finance\/payments/)
    await snap(page, info, `${locale}-${role}-1-first`)
    await next(page)

    await atStep(page, 'refund', 'approve')
    await waiting(page)
    await snap(page, info, `${locale}-${role}-2-waiting`)
    await page.locator('[data-tour="refund-approve"]').click()

    await atStep(page, 'refund', 'approveConfirm')
    await waiting(page)
    const confirm = page.locator('[data-tour="refund-approve-confirm"]')
    await expect(confirm).toBeEnabled()
    await confirm.click()

    await atStep(page, 'refund', 'invoices')
    await expect(page.getByText(locale === 'ar' ? 'وافقت على الاسترداد' : 'Refund approved').first()).toBeVisible()
    await page.locator('[data-tour="tab-invoices"]:visible').first().click()
    await expect(page).toHaveURL(/\/finance\/invoices/)

    await atStep(page, 'refund', 'open')
    await page.locator('[data-tour="invoice-row"]:visible').first().click()
    await expect(page).toHaveURL(/\/finance\/invoices\/INV-/)

    await atStep(page, 'refund', 'refund')
    const direct = page.locator('[data-tour="page-secondary"]:visible')
    if (await direct.count()) await direct.first().click()
    else {
      await page.locator('[data-tour="page-more"]:visible').first().click()
      await page.getByRole('menuitem', { name: locale === 'ar' ? 'استرداد' : 'Refund' }).click()
    }

    await atStep(page, 'refund', 'amount')
    await page.locator('[data-tour="refund-amount"] input').fill('50')
    await next(page)

    await atStep(page, 'refund', 'reason')
    await page.locator('[data-tour="refund-reason"] button').first().click()
    await page.getByRole('option').first().click()

    await atStep(page, 'refund', 'confirm')
    await waiting(page)
    await snap(page, info, `${locale}-${role}-3-last`)
    await page.locator('[data-tour="refund-confirm"]').click()

    await done(page)
    await expect(page.getByText(locale === 'ar' ? 'انرسل الاسترداد' : 'Refund sent').first()).toBeVisible()
    await snap(page, info, `${locale}-${role}-4-done`)
    await expect(card(page)).toContainText(locale === 'ar' ? 'كفو! خلّصت الجولة' : 'Nice! Tour finished')
  })
}
