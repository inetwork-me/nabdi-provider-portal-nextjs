// Guided tours v2: «أضف ممارس» (practitioners) end to end: fills the Add practitioner form field by field and saves a
// real practitioner (licence check pending). Admin in AR + EN, the coordinator in EN.
import { test, expect } from '@playwright/test'
import { atStep, card, done, next, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

async function startTour(page, locale, role, key) {
  await page.goto(url(locale, '/help', role), { waitUntil: 'networkidle' })
  const row = page.locator(`[data-tour-row="${key}"] button`).last()
  await expect(async () => {
    if (!(await row.isVisible())) await page.getByRole('button', { name: /^(All tours|كل الجولات)/ }).click()
    await expect(row).toBeVisible({ timeout: 1500 })
  }).toPass({ timeout: 30000 })
  await row.click()
}
const noNext = (page) => expect(card(page).locator('button').filter({ hasText: /^(التالي|Next)$/ })).toHaveCount(0)

const shot = (page, info, name) => (process.env.TOURS_SHOTS ? page.screenshot({ path: `${process.env.TOURS_SHOTS}/practitioners-${name}-${info.project.name}.png` }) : null)

for (const [locale, role] of [['ar', 'admin'], ['en', 'admin'], ['en', 'coordinator']]) {
  test(`practitioners (${locale}, ${role})`, async ({ page }, info) => {
    test.setTimeout(90000)
    const tag = `${locale}-${role}`
    const ar = locale === 'ar'
    await startTour(page, locale, role, 'practitioners')

    await atStep(page, 'practitioners', 'licence')
    await expect(page).toHaveURL(/\/home-care\/practitioners/)
    await shot(page, info, `${tag}-1-first`)
    await next(page)

    await atStep(page, 'practitioners', 'add')
    await waiting(page)
    await noNext(page)
    await shot(page, info, `${tag}-2-waiting`)
    await page.locator('[data-tour="page-primary"]:visible').first().click()

    await atStep(page, 'practitioners', 'name')
    await page.locator('[data-tour="prac-name"] input').fill(ar ? 'ريم العنزي' : 'Reem Al-Anazi')
    await next(page)
    await atStep(page, 'practitioners', 'nameOther')
    await page.locator('[data-tour="prac-name-other"] input').fill(ar ? 'Reem Al-Anazi' : 'ريم العنزي')
    await next(page)
    await atStep(page, 'practitioners', 'scfhs')
    await page.locator('[data-tour="prac-scfhs"] input').fill('14-RN-73519')
    await next(page)
    await atStep(page, 'practitioners', 'mobile')
    await page.locator('[data-tour="prac-mobile"] input').fill('551234567')
    await next(page)

    // Picking a district moves the tour on.
    await atStep(page, 'practitioners', 'areas')
    await page.locator('[data-tour="prac-areas"] [role="combobox"]').click()
    await page.getByRole('option').first().click()
    await page.keyboard.press('Escape')

    await atStep(page, 'practitioners', 'save')
    await page.locator('[data-tour="prac-services"] [role="checkbox"]').first().click()
    await shot(page, info, `${tag}-3-last`)
    await page.locator('[data-tour="prac-save"]').click()
    await done(page)
    await expect(page.locator('[data-sonner-toast]').filter({ hasText: /انضاف الممارس|Practitioner added/ })).toBeVisible()
    await shot(page, info, `${tag}-4-done`)
  })
}
