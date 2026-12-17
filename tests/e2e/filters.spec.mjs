// Filter bars (user fix 2026-12-17): every list page's chips are the dropdowns' own choices. Picking an option adds its
// chip, removing the chip puts that dropdown back, and «مسح الفلاتر» / Clear all clear the chips for good (nothing
// comes back). Desktop width, AR + EN, as the admin. Reads only: no data changes.
import { test, expect } from '@playwright/test'
import { url } from './tour-helpers.mjs'

const PAGES = ['/bookings/list', '/finance/invoices', '/home-care/visits', '/home-care/practitioners', '/reviews', '/services', '/services/log']

const bar = (page) => page.locator('[data-slot="filter-bar"] > div:visible').first()
const chips = (page) => bar(page).locator('[data-slot="filter-chip"]')

/** Pick the last option of the bar's first dropdown; returns the picked label. */
async function pickFirst(page) {
  const trigger = bar(page).locator('[role="combobox"]').first()
  await trigger.click()
  const option = page.locator('[role="option"]').last()
  const label = (await option.innerText()).trim()
  await option.click()
  await expect(chips(page)).toHaveCount(1)
  await expect(chips(page).first()).toContainText(label)
  await expect(trigger).toContainText(label)
  return trigger
}

for (const locale of ['ar', 'en']) {
  for (const path of PAGES) {
    test(`filters ${path} (${locale})`, async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop', 'one width is enough: the chips are the same component')
      test.setTimeout(60000)
      await page.goto(url(locale, path, 'admin'), { waitUntil: 'networkidle' })
      await expect(chips(page)).toHaveCount(0)

      // Removing the chip puts the dropdown back on its default.
      const trigger = await pickFirst(page)
      await chips(page).first().getByRole('button').click()
      await expect(chips(page)).toHaveCount(0)
      await expect(page).not.toHaveURL(/[?&](status|range|clinic|ch|method|practitioner|profession|rating|category|visit|result|days)=/)

      // «مسح الفلاتر» clears it, and nothing comes back after the page settles.
      await pickFirst(page)
      await bar(page).getByRole('button', { name: /^(مسح الفلاتر|امسح الفلاتر|Clear filters|Reset filters)$/ }).click()
      await expect(chips(page)).toHaveCount(0)
      await page.waitForTimeout(800)
      await expect(chips(page)).toHaveCount(0)

      // Clear all does the same.
      await pickFirst(page)
      await bar(page).getByRole('button', { name: /^(مسح الكل|Clear all)$/ }).click()
      await expect(chips(page)).toHaveCount(0)
      await page.waitForTimeout(800)
      await expect(chips(page)).toHaveCount(0)
      await expect(trigger).not.toHaveText('')
    })
  }
}
