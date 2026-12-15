// Guided tours v2: «حل تعارض في الجدول» (schedule-conflict) end to end, as the admin, from Help «كل الجولات».
// Resolves the first conflict of the week that has one, then resets the data. TOURS_SHOTS=<folder> saves screenshots.
import { test, expect } from '@playwright/test'
import { atStep, done, next, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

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

const TOUR = 'schedule-conflict'

for (const locale of ['ar', 'en']) {
  test(`${TOUR} (${locale})`, async ({ page }, info) => {
    test.setTimeout(120000)
    await start(page, locale, 'admin')

    await atStep(page, TOUR, 'alert')
    await expect(page).toHaveURL(/\/schedule\/staff\?.*week=/)
    const chips = page.locator('[data-slot="shift-chip"][data-kind="conflict"]')
    const before = await chips.count()
    expect(before).toBeGreaterThan(0)
    await waiting(page)
    await shot(page, info, locale, '1-first')
    await page.locator('[data-tour="staff-conflict"] button').click()

    await atStep(page, TOUR, 'options')
    await expect(page.locator('[data-tour="conflict-options"]')).toBeVisible()
    await shot(page, info, locale, '2-waiting')
    // The other branch's shift: always possible (trimming needs a free doctor).
    await page.locator('[data-tour="conflict-options"] [role="radio"]').last().click()
    await next(page)

    await atStep(page, TOUR, 'resolve')
    await page.locator('[data-tour="conflict-confirm"]').click()

    await atStep(page, TOUR, 'grid')
    await expect(chips).toHaveCount(before - 1)
    await shot(page, info, locale, '3-last')
    await next(page)
    await done(page)
    await shot(page, info, locale, '4-done')
  })
}
