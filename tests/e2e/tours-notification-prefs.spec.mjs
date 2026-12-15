// Guided tours v2: «إعدادات التنبيهات» (notification-prefs) end to end from Help, as the admin (scope step) and the
// accountant (own prefs: no scope step). Toggles a notification off and on, sets quiet hours (demo data), then resets.
import { test, expect } from '@playwright/test'
import { atStep, card, done, next, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

const SHOTS = process.env.PP_SHOTS
const snap = (page, info, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/notification-prefs-${info.project.name}-${name}.png` }) : null)

async function startFromHelp(page, locale, role, key) {
  await page.goto(url(locale, '/help', role), { waitUntil: 'networkidle' })
  const row = page.locator(`[data-tour-row="${key}"] button`).last()
  await expect(async () => {
    if (!(await row.isVisible())) await page.getByRole('button', { name: /^(All tours|كل الجولات)/ }).click()
    await expect(row).toBeVisible({ timeout: 1500 })
  }).toPass({ timeout: 30000 })
  await row.click()
}

for (const [role, locale] of [['admin', 'ar'], ['admin', 'en'], ['accountant', 'ar']]) {
  test(`notification-prefs as ${role} (${locale})`, async ({ page }, info) => {
    test.setTimeout(120000)
    await startFromHelp(page, locale, role, 'notification-prefs')

    if (role === 'admin') {
      await atStep(page, 'notification-prefs', 'scope')
      await snap(page, info, `${locale}-${role}-1-first`)
      await next(page)
    }

    await atStep(page, 'notification-prefs', 'matrix')
    if (role !== 'admin') await snap(page, info, `${locale}-${role}-1-first`)
    await next(page)

    await atStep(page, 'notification-prefs', 'off')
    await waiting(page)
    await snap(page, info, `${locale}-${role}-2-waiting`)
    const sw = page.locator('[data-tour="prefs-cell"] [role="switch"]')
    const before = await sw.getAttribute('aria-checked')
    await sw.click()

    await atStep(page, 'notification-prefs', 'on')
    await expect(sw).not.toHaveAttribute('aria-checked', before)
    await sw.click()

    await atStep(page, 'notification-prefs', 'quiet')
    await expect(sw).toHaveAttribute('aria-checked', before)
    await page.locator('[data-tour="prefs-quiet-on"]').click()

    await atStep(page, 'notification-prefs', 'from')
    await snap(page, info, `${locale}-${role}-3-last`)
    await page.locator('[data-tour="prefs-quiet-from"] button').first().click()
    await page.locator('[role="option"][aria-selected="false"]').first().click()

    await done(page)
    await snap(page, info, `${locale}-${role}-4-done`)
    await expect(card(page)).toContainText(locale === 'ar' ? 'كفو! خلّصت الجولة' : 'Nice! Tour finished')
  })
}
