// Guided tours v2 · «وقّف استقبال الحجوزات» (pause-bookings) end to end, as the admin (the only role that runs it), from
// Help. Pauses Nabdi bookings for an hour through the real dialog, then resumes them from the paused banner: the demo
// branch ends accepting again. Screenshots go to $TOUR_SHOTS when set.
import { test, expect } from '@playwright/test'
import { atStep, card, done, next, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

const TOUR = 'pause-bookings'
const shot = (page, info, locale, name) => (process.env.TOUR_SHOTS ? page.screenshot({ path: `${process.env.TOUR_SHOTS}/${TOUR}-${locale}-${info.project.name}-${name}.png` }) : null)
async function startFromHelp(page, locale, role) {
  await page.goto(url(locale, '/help', role), { waitUntil: 'networkidle' })
  const row = page.locator(`[data-tour-row="${TOUR}"] button`).last()
  await expect(async () => {
    if (!(await row.isVisible())) await page.getByRole('button', { name: /^(All tours|كل الجولات)/ }).click()
    await expect(row).toBeVisible({ timeout: 1500 })
  }).toPass({ timeout: 30000 })
  await row.click()
}

for (const locale of ['ar', 'en']) {
  test(`${TOUR} (${locale})`, async ({ page }, info) => {
    await startFromHelp(page, locale, 'admin')
    const pill = page.locator('[data-tour="bookings-status"]:visible').first()

    await atStep(page, TOUR, 'status')
    await expect(page).toHaveURL(new RegExp(`/${locale}/?(\\?|$)`))
    await waiting(page)
    await expect(pill).toHaveAttribute('data-status', 'accepting')
    await shot(page, info, locale, '1-first')
    await pill.click()

    // The duration and the confirm are one step: the card points at «أوقف الاستقبال» and keeps off the options.
    await atStep(page, TOUR, 'confirm')
    await page.locator('[data-tour="pause-options"] [role="radio"]').nth(1).click()
    await waiting(page)
    await shot(page, info, locale, '2-waiting')
    await page.locator('[data-tour="pause-confirm"]').click()

    await atStep(page, TOUR, 'banner')
    await expect(pill).toHaveAttribute('data-status', 'paused')
    await expect(page.locator('[data-tour="paused-banner"]')).toBeVisible()
    await next(page)

    await atStep(page, TOUR, 'resume')
    await waiting(page)
    await shot(page, info, locale, '3-last')
    await page.locator('[data-tour="paused-resume"]').click()

    await done(page)
    await expect(card(page)).toContainText(locale === 'ar' ? 'رجّعته' : 'resumed them')
    await shot(page, info, locale, '4-done')
    await expect(pill).toHaveAttribute('data-status', 'accepting')
    await expect(page.locator('[data-tour="paused-banner"]')).toHaveCount(0)
  })
}
