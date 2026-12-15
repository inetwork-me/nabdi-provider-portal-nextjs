// Guided tours v2: «راجع التسوية الأسبوعية» (settlement) end to end from Help, as the accountant and the admin.
// Downloads a week's PDF, opens a closed week and sends Nabdi a note on it (demo data), then resets the data.
import { test, expect } from '@playwright/test'
import { atStep, card, done, next, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

const SHOTS = process.env.PP_SHOTS
const snap = (page, info, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/settlement-${info.project.name}-${name}.png` }) : null)

/** Start a tour from Help: the suggested row, else the «كل الجولات» sheet (retried until the page is hydrated). */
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
  test(`settlement as ${role} (${locale})`, async ({ page, context }, info) => {
    test.setTimeout(120000)
    await startFromHelp(page, locale, role, 'settlement')

    await atStep(page, 'settlement', 'weeks')
    await expect(page).toHaveURL(/\/finance\/?(\?|$)/)
    await snap(page, info, `${locale}-${role}-1-first`)
    await next(page)

    await atStep(page, 'settlement', 'bank')
    await next(page)

    // The PDF opens the print view in a new tab: the tour moves on with the click.
    await atStep(page, 'settlement', 'pdf')
    await waiting(page)
    await snap(page, info, `${locale}-${role}-2-waiting`)
    const popup = context.waitForEvent('page').catch(() => null)
    await page.locator('[data-tour="settle-pdf"]:visible').first().click()
    const tab = await popup
    await tab?.close()

    await atStep(page, 'settlement', 'week')
    await page.locator('[data-tour="settle-week"]:visible').first().click()
    await expect(page).toHaveURL(/\/finance\/settlements\/\d{4}-\d{2}-\d{2}/)

    await atStep(page, 'settlement', 'issue')
    await waiting(page)
    // ≥ 1024 the button itself; below it the ⋯ menu holds «عندي ملاحظة».
    const direct = page.locator('[data-tour="page-secondary"]:visible')
    if (await direct.count()) await direct.first().click()
    else {
      await page.locator('[data-tour="page-more"]:visible').first().click()
      await page.getByRole('menuitem', { name: locale === 'ar' ? 'عندي ملاحظة' : 'Report an issue' }).click()
    }

    await atStep(page, 'settlement', 'type')
    await page.locator('[data-tour="issue-type"] button').first().click()
    await page.getByRole('option').first().click()

    await atStep(page, 'settlement', 'details')
    await page.locator('[data-tour="issue-details"] textarea').fill(locale === 'ar' ? 'جلسة 3 رجب ما طلعت في التسوية' : 'The 3 Rajab session is missing')
    await next(page)

    await atStep(page, 'settlement', 'send')
    await waiting(page)
    await snap(page, info, `${locale}-${role}-3-last`)
    await page.locator('[data-tour="issue-send"]').click()

    await done(page)
    await expect(page.getByText(locale === 'ar' ? 'وصلت ملاحظتك' : 'Issue received').first()).toBeVisible()
    await snap(page, info, `${locale}-${role}-4-done`)
    await expect(card(page)).toContainText(locale === 'ar' ? 'كفو! خلّصت الجولة' : 'Nice! Tour finished')
  })
}
