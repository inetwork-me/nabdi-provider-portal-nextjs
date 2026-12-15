// Guided tours v2: «اخفِ خدمة أو أظهرها» (hide-service) end to end, from Help «كل الجولات», as the admin and the
// coordinator: hides the first home service, shows it again, opens the change log. Resets the data.
// TOURS_SHOTS=<folder> saves screenshots.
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

const TOUR = 'hide-service'

for (const locale of ['ar', 'en']) {
  for (const role of ['admin', 'coordinator']) {
    test(`${TOUR} as ${role} (${locale})`, async ({ page }, info) => {
      test.setTimeout(120000)
      await start(page, locale, role)

      await atStep(page, TOUR, 'hide')
      await expect(page).toHaveURL(/\/services\?visit=home/)
      await waiting(page)
      await shot(page, info, locale, `${role}-1-first`)
      const sw = page.locator('[data-tour="service-visible"]:visible [role="switch"]').first()
      await sw.click()

      await atStep(page, TOUR, 'confirm')
      await shot(page, info, locale, `${role}-2-waiting`)
      await page.locator('[data-tour="hide-confirm"]').click()

      await atStep(page, TOUR, 'show')
      await expect(sw).toHaveAttribute('data-state', 'unchecked')
      await sw.click()
      await expect(sw).toHaveAttribute('data-state', 'checked')

      await atStep(page, TOUR, 'log')
      await shot(page, info, locale, `${role}-3-last`)
      await page.locator('[data-tour="tab-log"]:visible').first().click()
      await done(page)
      await shot(page, info, locale, `${role}-4-done`)
    })
  }
}
