// Guided tours v2: «أيام وساعات العمل» (working-days) end to end, as the admin, from Help «كل الجولات».
// Opens the first closed day (Friday), saves, adds a special-hours period from today, then resets the data.
// TOURS_SHOTS=<folder> saves screenshots of the first, waiting, last step and the done card.
import { test, expect } from '@playwright/test'
import { atStep, done, next, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

const TOUR = 'working-days'
async function start(page, locale, role) {
  await page.goto(url(locale, '/help', role), { waitUntil: 'networkidle' })
  const row = page.locator(`[data-tour-row="${TOUR}"] button`).last()
  await expect(async () => {
    if (!(await row.isVisible())) await page.getByRole('button', { name: /^(All tours|كل الجولات)/ }).click()
    await expect(row).toBeVisible({ timeout: 1500 })
  }).toPass({ timeout: 30000 })
  await row.click()
}
const shot = (page, info, locale, name) =>
  process.env.TOURS_SHOTS ? page.screenshot({ path: `${process.env.TOURS_SHOTS}/${TOUR}-${locale}-${info.project.name}-${name}.png` }) : null

for (const locale of ['ar', 'en']) {
  test(`${TOUR} (${locale})`, async ({ page }, info) => {
    test.setTimeout(120000)
    await start(page, locale, 'admin')

    await atStep(page, TOUR, 'week')
    await expect(page).toHaveURL(/\/schedule\/?(\?|$)/)
    await shot(page, info, locale, '1-first')
    await next(page)

    await atStep(page, TOUR, 'open')
    await waiting(page)
    await shot(page, info, locale, '2-waiting')
    const day = page.locator('[data-tour="hours-closed"]')
    await day.click()
    await expect(day).toHaveAttribute('data-state', 'checked')

    await atStep(page, TOUR, 'save')
    await page.locator('[data-tour="page-primary"]:visible').first().click()

    await atStep(page, TOUR, 'special')
    // Let the save land first: the refreshed rows remount the view (key = schedule.updatedAt), which would close a
    // dialog opened before it. Friday is open now, so no closed-day hook is left.
    await expect(page.getByText(/انحفظت ساعات العمل|Working hours saved/).first()).toBeVisible()
    await expect(page.locator('[data-tour="hours-closed"]')).toHaveCount(0)
    await page.locator('[data-tour="hours-special-add"]').click()

    await atStep(page, TOUR, 'dates')
    await expect(page.locator('[data-tour="date-range"]')).toBeVisible()
    await next(page)

    await atStep(page, TOUR, 'specialSave')
    await page.locator('[data-tour="special-save"]').click()

    await atStep(page, TOUR, 'periods')
    await shot(page, info, locale, '3-last')
    await next(page)
    await done(page)
    await shot(page, info, locale, '4-done')

    // The data changed: Friday open, and a second special period next to Ramadan.
    await page.goto(url(locale, '/schedule'))
    await expect(page.locator('[data-weekday="5"] [role="switch"]')).toHaveAttribute('data-state', 'checked')
    await expect(page.locator('[data-tour="hours-special"] li')).toHaveCount(2)
  })
}
