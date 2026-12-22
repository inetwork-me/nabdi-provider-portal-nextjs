// User menu «جولة سريعة» / "Quick tour" on every page (no trip to Help, like Nabdi Supply): one tour = an item that
// starts it; several = a sub-menu with this module's flows (the page's own first, ✓ done) + «كل الجولات (N)». Below md:
// a second Bottom Sheet.
import { test, expect } from '@playwright/test'
import { card, resetData, url } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

const QUICK = { ar: 'جولة سريعة', en: 'Quick tour' }
const sub = (page) => page.locator('[data-slot="quick-tour-menu"]')
async function openQuick(page, locale) {
  const quick = page.getByRole('menuitem', { name: QUICK[locale] })
  await expect(async () => {
    if (!(await quick.isVisible())) await page.locator('header [data-tour="user-menu"]').click()
    await expect(quick).toBeVisible({ timeout: 1000 })
  }).toPass({ timeout: 20000 })
  return quick
}

test('ar: Bookings list → sub-menu with every Bookings flow, the page tour first; picking one starts it', async ({ page }) => {
  await page.goto(url('ar', '/bookings/list', 'admin'), { waitUntil: 'networkidle' })
  await (await openQuick(page, 'ar')).click()
  const rows = sub(page).locator('[data-quick-tour]')
  await expect(rows.first()).toHaveAttribute('data-quick-tour', 'reschedule-cancel')
  for (const k of ['reply-request', 'new-booking', 'check-in', 'no-show', 'case-plan', 'pay-at-clinic'])
    await expect(sub(page).locator(`[data-quick-tour="${k}"]`)).toBeVisible()
  await expect(sub(page).locator('[data-quick-tour="settlement"]')).toHaveCount(0)
  await expect(rows.last()).toHaveText(/كل الجولات \(\d+\)/)
  await sub(page).locator('[data-quick-tour="new-booking"]').click()
  await expect(card(page)).toBeVisible()
})

test('en: Reviews → its two flows; «All tours (N)» opens the tours Sheet in place', async ({ page }) => {
  await page.goto(url('en', '/reviews', 'admin'), { waitUntil: 'networkidle' })
  await (await openQuick(page, 'en')).click()
  await expect(sub(page).locator('[data-quick-tour]')).toHaveCount(3)
  await sub(page).locator('[data-quick-tour="all"]').click()
  await expect(page.getByRole('dialog').filter({ hasText: /All tours \(\d+\)/ })).toBeVisible()
  await expect(page).toHaveURL(/\/en\/reviews/)
})

test('en: one tour for the role = a plain item that starts it (receptionist on Finance)', async ({ page }) => {
  await page.goto(url('en', '/finance/invoices', 'receptionist'), { waitUntil: 'networkidle' })
  const quick = await openQuick(page, 'en')
  await expect(quick).not.toHaveAttribute('aria-haspopup', /.+/)
  await quick.click()
  await expect(card(page)).toBeVisible()
})

test('phone 390: the flows open in a second Bottom Sheet', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(url('ar', '/schedule', 'admin'), { waitUntil: 'networkidle' })
  await (await openQuick(page, 'ar')).click()
  const sheet = page.locator('[data-slot="quick-tour-sheet"]')
  await expect(sheet).toBeVisible()
  await expect(sheet.locator('[data-quick-tour="working-days"]')).toBeVisible()
  await expect(sheet.locator('[data-quick-tour="leave-holidays"]')).toBeVisible()
  await sheet.locator('[data-quick-tour="leave-holidays"]').click()
  await expect(card(page)).toBeVisible()
})
