// Guided tours v2: «أضف خدمة أو عدّل سعرها» (edit-service) end to end, from Help «كل الجولات»: as the admin (adds a
// service, changes the first price within 15%) and as the coordinator (adds a home service). Resets the data.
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

const TOUR = 'edit-service'
const NAME = { ar: ['جلسة تغذية', 'Nutrition session'], en: ['Nutrition session', 'جلسة تغذية'] }

async function addService(page, locale) {
  await atStep(page, TOUR, 'add')
  await page.locator('[data-tour="page-primary"]:visible').first().click()
  await atStep(page, TOUR, 'name')
  await page.locator('[data-tour="service-name"] input').fill(NAME[locale][0])
  await next(page)
  await atStep(page, TOUR, 'nameOther')
  await page.locator('[data-tour="service-name-other"] input').fill(NAME[locale][1])
  await next(page)
  await atStep(page, TOUR, 'price')
  await page.locator('[data-tour="service-price"] input').fill('200')
  await next(page)
  await atStep(page, TOUR, 'branches')
}

for (const locale of ['ar', 'en']) {
  test(`${TOUR} as admin (${locale})`, async ({ page }, info) => {
    test.setTimeout(150000)
    await start(page, locale, 'admin')
    await atStep(page, TOUR, 'services')
    await expect(page).toHaveURL(/\/services\/?(\?|$)/)
    await shot(page, info, locale, 'admin-1-first')
    await next(page)

    await addService(page, locale)
    await shot(page, info, locale, 'admin-2-waiting')
    await page.locator('[data-tour="service-branches"] [role="combobox"]').click()
    await page.locator('[role="option"]:visible').first().click()
    await page.keyboard.press('Escape')
    await atStep(page, TOUR, 'send')
    await page.locator('[data-tour="service-submit"]').click()

    await atStep(page, TOUR, 'menu')
    await page.locator('[data-tour="service-menu"]:visible').first().click()
    await page.getByRole('menuitem', { name: /^(عدّل السعر|Edit price)$/ }).click()

    await atStep(page, TOUR, 'newPrice')
    await page.locator('[data-tour="price-field"] input').fill('270')
    await next(page)

    await atStep(page, TOUR, 'priceSave')
    await page.locator('[data-tour="price-save"]').click()
    await atStep(page, TOUR, 'pending')
    await shot(page, info, locale, 'admin-3-last')
    await page.locator('[data-tour="tab-pending"]:visible').first().click()
    await done(page)
    await shot(page, info, locale, 'admin-4-done')
    await expect(page.getByText(NAME[locale][0]).first()).toBeVisible()
  })

  test(`${TOUR} as coordinator (${locale})`, async ({ page }, info) => {
    test.setTimeout(150000)
    await start(page, locale, 'coordinator')
    await atStep(page, TOUR, 'services')
    await expect(page).toHaveURL(/\/services\/?(\?|$)/)
    await shot(page, info, locale, 'coordinator-1-first')
    await next(page)
    await addService(page, locale)
    // One branch: already chosen.
    await next(page)
    await atStep(page, TOUR, 'send')
    await page.locator('[data-tour="service-submit"]').click()
    await atStep(page, TOUR, 'pending')
    await shot(page, info, locale, 'coordinator-3-last')
    await page.locator('[data-tour="tab-pending"]:visible').first().click()
    await done(page)
    await shot(page, info, locale, 'coordinator-4-done')
  })
}
