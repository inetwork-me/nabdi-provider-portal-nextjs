// Guided tours v2: «العقد والحساب البنكي» (contract-bank) end to end from Help, as the admin.
// Sends a settlement-account change with the demo code the dialog shows (demo data), then resets the data.
import { test, expect } from '@playwright/test'
import { atStep, card, done, next, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

const SHOTS = process.env.PP_SHOTS
const snap = (page, info, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/contract-bank-${info.project.name}-${name}.png` }) : null)

async function startFromHelp(page, locale, role, key) {
  await page.goto(url(locale, '/help', role), { waitUntil: 'networkidle' })
  const row = page.locator(`[data-tour-row="${key}"] button`).last()
  await expect(async () => {
    if (!(await row.isVisible())) await page.getByRole('button', { name: /^(All tours|كل الجولات)/ }).click()
    await expect(row).toBeVisible({ timeout: 1500 })
  }).toPass({ timeout: 30000 })
  await row.click()
}

const BANK = { ar: 'الحساب البنكي والتحصيل', en: 'Bank & collection' }

for (const locale of ['ar', 'en']) {
  test(`contract-bank as admin (${locale})`, async ({ page }, info) => {
    test.setTimeout(150000)
    await startFromHelp(page, locale, 'admin', 'contract-bank')

    await atStep(page, 'contract-bank', 'rates')
    await snap(page, info, `${locale}-admin-1-first`)
    await next(page)

    await atStep(page, 'contract-bank', 'bank')
    const nav = page.locator('[data-tour="settings-nav"]')
    const link = nav.getByRole('link', { name: BANK[locale], exact: true })
    // Links ≥ 1024, a Select below: wait for whichever this width shows.
    await expect(link.or(nav.getByRole('combobox')).first()).toBeVisible()
    if (await link.isVisible()) await link.click()
    else {
      await nav.getByRole('combobox').click()
      await page.getByRole('option', { name: BANK[locale], exact: true }).click()
    }
    await expect(page).toHaveURL(/\/settings\/bank/)

    await atStep(page, 'contract-bank', 'account')
    await next(page)

    await atStep(page, 'contract-bank', 'change')
    await waiting(page)
    await snap(page, info, `${locale}-admin-2-waiting`)
    await page.locator('[data-tour="bank-change"]').click()

    await atStep(page, 'contract-bank', 'iban')
    await page.locator('[data-tour="bank-iban"] input').fill('SA0380000000608010167519')
    await next(page)

    await atStep(page, 'contract-bank', 'holder')
    await next(page)

    await atStep(page, 'contract-bank', 'letter')
    await page.locator('[data-tour="bank-letter"] input[type="file"]').setInputFiles({ name: 'bank-letter.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 demo') })
    await next(page)

    // The demo code is shown under the code field (never prefilled).
    await atStep(page, 'contract-bank', 'otp')
    const otp = page.locator('[data-tour="bank-otp"]')
    await expect(otp.locator('bdi')).toHaveText(/^\d{6}$/)
    const code = (await otp.locator('bdi').textContent()).trim()
    await otp.locator('input').fill(code)
    // Typed text waits for Next (or Enter).
    await next(page)

    await atStep(page, 'contract-bank', 'submit')
    await waiting(page)
    await snap(page, info, `${locale}-admin-3-last`)
    await page.locator('[data-tour="bank-submit"]').click()

    await atStep(page, 'contract-bank', 'methods')
    await expect(page.locator('[data-tour="bank-change"]')).toBeDisabled()
    await next(page)

    await done(page)
    await snap(page, info, `${locale}-admin-4-done`)
    await expect(card(page)).toContainText(locale === 'ar' ? 'كفو! خلّصت الجولة' : 'Nice! Tour finished')
  })
}
