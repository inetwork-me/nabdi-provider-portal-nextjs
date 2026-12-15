// Guided tours v2: «بدّل الممارس» (substitute) end to end on the first visit of the list (opened by clicking it). Sends a real substitute
// request (the visit stays with its practitioner until the patient agrees). Admin in AR + EN, the coordinator in EN.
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

const shot = (page, info, name) => (process.env.TOURS_SHOTS ? page.screenshot({ path: `${process.env.TOURS_SHOTS}/substitute-${name}-${info.project.name}.png` }) : null)

for (const [locale, role] of [['ar', 'admin'], ['en', 'admin'], ['en', 'coordinator']]) {
  test(`substitute (${locale}, ${role})`, async ({ page }, info) => {
    test.setTimeout(90000)
    const tag = `${locale}-${role}`
    await startTour(page, locale, role, 'substitute')

    await atStep(page, 'substitute', 'open')
    await expect(page).toHaveURL(/\/home-care\/visits\/?(\?|$)/)
    await waiting(page)
    await shot(page, info, `${tag}-1-first`)
    await page.locator('[data-tour="visit-row"]:visible').first().click()

    await atStep(page, 'substitute', 'current')
    await expect(page).toHaveURL(/\/home-care\/visits\/NB-HV-/)
    await next(page)

    await atStep(page, 'substitute', 'change')
    await waiting(page)
    await noNext(page)
    await shot(page, info, `${tag}-2-waiting`)
    await page.locator('[data-tour="page-primary"]:visible').first().click()

    // The first free substitute is preselected: Next once the list has loaded.
    await atStep(page, 'substitute', 'who')
    await expect(page.locator('[data-tour="substitute-practitioner"] [role="combobox"]')).toBeVisible()
    await expect(page.locator('[data-tour="substitute-practitioner"] [role="combobox"]')).toBeEnabled()
    await next(page)

    await atStep(page, 'substitute', 'reason')
    const reason = page.locator('[data-tour="substitute-reason"] [role="combobox"]')
    await reason.click()
    await page.getByRole('option').nth(1).click()

    await atStep(page, 'substitute', 'send')
    await page.locator('[data-tour="substitute-send"]').click()

    await atStep(page, 'substitute', 'pending')
    await expect(page.locator('[data-tour="visit-pending"]')).toBeVisible()
    await shot(page, info, `${tag}-3-last`)
    await next(page)
    await done(page)
    await shot(page, info, `${tag}-4-done`)
  })
}
