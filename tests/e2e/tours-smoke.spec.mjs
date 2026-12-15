// Guided tours v2 · smoke over every tour that is still a mechanical conversion (all steps 'manual'): start it from the
// Help «كل الجولات» list as a role that can run it and press Next until the done card. Catches a tour that gets stuck
// (no card, a step that never shows). Pilot tours have their own specs. Slow: run on its own with --workers=1.
import { test, expect } from '@playwright/test'
import { TOURS, tourRoles } from '../../src/lib/domain/tours.js'
import { card, done, resetData, url } from './tour-helpers.mjs'

test.beforeAll(async ({ request }) => resetData(request))
test.afterAll(async ({ request }) => resetData(request))

const MECHANICAL = TOURS.filter((t) => t.steps.every((s) => s.advanceOn === 'manual'))

for (const t of MECHANICAL) {
  const role = tourRoles(t.key)[0]?.role ?? 'admin'
  test(`${t.key} as ${role}`, async ({ page }) => {
    test.setTimeout(120000)
    await page.goto(url('en', '/help', role), { waitUntil: 'networkidle' })
    // The tour's row: in the suggested list, else in the «All tours» sheet (retried until the page is hydrated).
    const row = page.locator(`[data-tour-row="${t.key}"] button`).last()
    await expect(async () => {
      if (!(await row.isVisible())) await page.getByRole('button', { name: /^All tours/ }).click()
      await expect(row).toBeVisible({ timeout: 1500 })
    }).toPass({ timeout: 30000 })
    await row.click()
    for (let i = 0; i < 20; i++) {
      await expect(card(page)).toBeVisible({ timeout: 20000 })
      if ((await card(page).getAttribute('data-tour-card')) === 'done') break
      const step = await card(page).getAttribute('data-tour-step')
      const nextBtn = card(page).locator('button').filter({ hasText: /^(Next|Finish)$/ })
      await expect(nextBtn).toBeVisible({ timeout: 20000 })
      await nextBtn.click()
      // Wait for the run to move (another step, or the done card) before reading the card again.
      await expect(async () => {
        const kind = await card(page).getAttribute('data-tour-card')
        expect(kind === 'done' || (await card(page).getAttribute('data-tour-step')) !== step).toBe(true)
      }).toPass({ timeout: 20000 })
    }
    await done(page)
  })
}
