// Guided tours v2: «قنوات الحجز» (booking-channels) end to end from Help, as the admin.
// Switches the first branch's online booking off and back on (demo data), copies the booking link, then resets the data.
import { test, expect } from '@playwright/test'
import { atStep, card, done, next, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

const SHOTS = process.env.PP_SHOTS
const snap = (page, info, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/booking-channels-${info.project.name}-${name}.png` }) : null)

async function startFromHelp(page, locale, role, key) {
  await page.goto(url(locale, '/help', role), { waitUntil: 'networkidle' })
  const row = page.locator(`[data-tour-row="${key}"] button`).last()
  await expect(async () => {
    if (!(await row.isVisible())) await page.getByRole('button', { name: /^(All tours|كل الجولات)/ }).click()
    await expect(row).toBeVisible({ timeout: 1500 })
  }).toPass({ timeout: 30000 })
  await row.click()
}

for (const locale of ['ar', 'en']) {
  test(`booking-channels as admin (${locale})`, async ({ page, context }, info) => {
    test.setTimeout(120000)
    await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {})
    await startFromHelp(page, locale, 'admin', 'booking-channels')

    await atStep(page, 'booking-channels', 'cards')
    await snap(page, info, `${locale}-admin-1-first`)
    await next(page)

    await atStep(page, 'booking-channels', 'off')
    await waiting(page)
    await snap(page, info, `${locale}-admin-2-waiting`)
    const sw = page.locator('[data-tour="channel-online"] [role="switch"]')
    const before = await sw.getAttribute('aria-checked')
    await sw.click()

    await atStep(page, 'booking-channels', 'on')
    await expect(sw).not.toHaveAttribute('aria-checked', before)
    await sw.click()

    await atStep(page, 'booking-channels', 'copy')
    await expect(sw).toHaveAttribute('aria-checked', before)
    await snap(page, info, `${locale}-admin-3-last`)
    await page.locator('[data-tour="channel-copy"]').click()

    await done(page)
    await snap(page, info, `${locale}-admin-4-done`)
    await expect(card(page)).toContainText(locale === 'ar' ? 'كفو! خلّصت الجولة' : 'Nice! Tour finished')
  })
}
